import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Project, ProjectData } from '@/lib/crochet/types';
import { toProjectSummary } from '@/lib/crochet/summary';
import type { PhotoResult, ProjectRepository, ProjectSummary } from './repository';

/**
 * 로컬 개발용 파일 저장소 (.data/ 폴더).
 * Supabase 환경변수가 없을 때 자동으로 사용된다. 서버리스 배포 환경에서는 쓰지 말 것.
 */
const ROOT = path.join(process.cwd(), '.data');
const DB = path.join(ROOT, 'projects.json');
const PHOTOS = path.join(ROOT, 'photos');

interface Stored {
  id: string;
  title: string;
  data: ProjectData;
  photo: string | null;
  updatedAt: string;
}

async function load(): Promise<Stored[]> {
  try {
    return JSON.parse(await fs.readFile(DB, 'utf8')) as Stored[];
  } catch {
    return [];
  }
}

async function save(rows: Stored[]): Promise<void> {
  await fs.mkdir(ROOT, { recursive: true });
  const tmp = `${DB}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(rows, null, 2));
  await fs.rename(tmp, DB);
}

const toProject = (r: Stored): Project => ({
  id: r.id,
  title: r.title,
  data: r.data,
  photoUrl: r.photo ? `/api/projects/${r.id}/photo?v=${encodeURIComponent(r.updatedAt)}` : null,
  updatedAt: r.updatedAt,
});

export class FileRepository implements ProjectRepository {
  readonly kind = 'file' as const;

  async list(): Promise<ProjectSummary[]> {
    const rows = await load();
    return rows
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((r) => toProjectSummary(toProject(r)));
  }

  async get(id: string): Promise<Project | null> {
    const r = (await load()).find((x) => x.id === id);
    return r ? toProject(r) : null;
  }

  async create(title: string, data: ProjectData): Promise<Project> {
    const rows = await load();
    const row: Stored = { id: randomUUID(), title, data, photo: null, updatedAt: new Date().toISOString() };
    rows.push(row);
    await save(rows);
    return toProject(row);
  }

  async update(id: string, patch: { title?: string; data?: ProjectData }): Promise<Project | null> {
    const rows = await load();
    const row = rows.find((x) => x.id === id);
    if (!row) return null;
    if (patch.title !== undefined) row.title = patch.title;
    if (patch.data !== undefined) row.data = patch.data;
    row.updatedAt = new Date().toISOString();
    await save(rows);
    return toProject(row);
  }

  async remove(id: string): Promise<void> {
    await this.removePhoto(id);
    await save((await load()).filter((x) => x.id !== id));
  }

  async putPhoto(id: string, bytes: Uint8Array, contentType: string): Promise<void> {
    await fs.mkdir(PHOTOS, { recursive: true });
    const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
    const file = `${id}.${ext}`;
    await fs.writeFile(path.join(PHOTOS, file), bytes);
    const rows = await load();
    const row = rows.find((x) => x.id === id);
    if (row) {
      row.photo = file;
      row.updatedAt = new Date().toISOString();
      await save(rows);
    }
  }

  async getPhoto(id: string): Promise<PhotoResult | null> {
    const row = (await load()).find((x) => x.id === id);
    if (!row?.photo) return null;
    const bytes = new Uint8Array(await fs.readFile(path.join(PHOTOS, path.basename(row.photo))));
    const ext = row.photo.split('.').pop();
    return { bytes, contentType: ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg' };
  }

  async removePhoto(id: string): Promise<void> {
    const rows = await load();
    const row = rows.find((x) => x.id === id);
    if (!row?.photo) return;
    await fs.rm(path.join(PHOTOS, path.basename(row.photo)), { force: true });
    row.photo = null;
    await save(rows);
  }

  async ping(): Promise<void> {}
}
