import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { CustomSymbol, Project, ProjectData } from '@/lib/crochet/types';
import { toProjectSummary } from '@/lib/crochet/summary';
import { hasThumb, newPhotoName, photoUrls, photoVersion, thumbPathOf, type PhotoSize } from '@/lib/photo';
import { keepShowcase, splitShowcase, toShopWork, toShowcaseItem, type Showcase, type ShowcaseItem, type ShopWork } from '@/lib/showcase';
import { readShopSite, type ShopSite } from '@/lib/shopSite';
import { keepShares, shareCount, splitShares, type ShareLink } from '@/lib/share';
import { galleryPath, usageOf, type PhotoResult, type PhotoUpload, type ProjectRepository, type ProjectSummary } from './repository';

const extOf = (type: string) => (type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg');
const typeOf = (file: string) => {
  const ext = file.split('.').pop();
  return ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
};
/** 사진 파일 이름 (사진마다 폴더를 나누지 않으므로 id 를 앞에 붙인다) */
const photoFile = (id: string, name: string) => `${id}/${name}`;

async function removeFiles(photo: string | null): Promise<void> {
  if (!photo) return;
  const files = hasThumb(photo) ? [photo, thumbPathOf(photo)] : [photo];
  // 예전 형식(id.jpg)도 지워지도록 basename 대신 PHOTOS 아래 상대 경로를 그대로 쓴다
  await Promise.all(files.map((f) => fs.rm(path.join(PHOTOS, safe(f)), { force: true })));
}

/** 저장된 상대 경로가 PHOTOS 밖을 가리키지 않게 한다 */
function safe(rel: string): string {
  return rel.split('/').map((seg) => path.basename(seg)).join('/');
}

/**
 * 로컬 개발용 파일 저장소 (.data/ 폴더).
 * Supabase 환경변수가 없을 때 자동으로 사용된다. 서버리스 배포 환경에서는 쓰지 말 것.
 */
const ROOT = path.join(process.cwd(), '.data');
const DB = path.join(ROOT, 'projects.json');
const PHOTOS = path.join(ROOT, 'photos');
/** 내 기호 목록 */
const SYMBOLS = path.join(ROOT, 'symbols.json');
/** 공방 사이트 설정 · 공방 사진 (photos/shop/) */
const SHOP_SITE = path.join(ROOT, 'shop-site.json');

async function loadSymbols(): Promise<CustomSymbol[]> {
  try {
    return JSON.parse(await fs.readFile(SYMBOLS, 'utf8')) as CustomSymbol[];
  } catch {
    return [];
  }
}

async function saveSymbols(list: CustomSymbol[]): Promise<void> {
  await fs.mkdir(ROOT, { recursive: true });
  const tmp = `${SYMBOLS}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(list, null, 2));
  await fs.rename(tmp, SYMBOLS);
}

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

const toProject = (r: Stored): Project => {
  const { data: d, showcase } = splitShowcase(r.data);
  const { data } = splitShares(d);
  return { id: r.id, title: r.title, data, ...photoUrls(r.id, r.photo), showcase, updatedAt: r.updatedAt };
};

export class FileRepository implements ProjectRepository {
  readonly kind = 'file' as const;

  async list(): Promise<ProjectSummary[]> {
    const rows = await load();
    return rows
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((r) => ({ ...toProjectSummary(toProject(r)), shares: shareCount(r.data) }));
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
    if (patch.data !== undefined) row.data = keepShares(keepShowcase(patch.data, splitShowcase(row.data).showcase), splitShares(row.data).shares);
    row.updatedAt = new Date().toISOString();
    await save(rows);
    return toProject(row);
  }

  async remove(id: string): Promise<void> {
    await this.removePhoto(id);
    await save((await load()).filter((x) => x.id !== id));
  }

  async putPhoto(id: string, photo: PhotoUpload, thumb?: PhotoUpload): Promise<void> {
    const rows = await load();
    const row = rows.find((x) => x.id === id);
    if (!row) return;
    const file = photoFile(id, `${newPhotoName()}.${extOf(photo.contentType)}`);
    await fs.mkdir(path.join(PHOTOS, id), { recursive: true });
    await fs.writeFile(path.join(PHOTOS, file), photo.bytes);
    await fs.writeFile(path.join(PHOTOS, thumbPathOf(file)), (thumb ?? photo).bytes);
    const old = row.photo;
    row.photo = file;
    row.updatedAt = new Date().toISOString();
    await save(rows);
    if (old && old !== file) await removeFiles(old);
  }

  async getPhoto(id: string, size: PhotoSize = 'full'): Promise<PhotoResult | null> {
    const row = (await load()).find((x) => x.id === id);
    if (!row?.photo) return null;
    const file = size === 'thumb' && hasThumb(row.photo) ? thumbPathOf(row.photo) : row.photo;
    const bytes = new Uint8Array(await fs.readFile(path.join(PHOTOS, safe(file))));
    return { version: photoVersion(row.photo), bytes, contentType: typeOf(file) };
  }

  async removePhoto(id: string): Promise<void> {
    const rows = await load();
    const row = rows.find((x) => x.id === id);
    if (!row?.photo) return;
    await removeFiles(row.photo);
    row.photo = null;
    await save(rows);
  }

  async setShowcase(id: string, showcase: Showcase): Promise<Project | null> {
    const rows = await load();
    const row = rows.find((x) => x.id === id);
    if (!row) return null;
    row.data = keepShowcase(splitShowcase(row.data).data, showcase);
    row.updatedAt = new Date().toISOString();
    await save(rows);
    return toProject(row);
  }

  async listShowcase(): Promise<ShowcaseItem[]> {
    return (await load())
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(toShowcaseItem)
      .filter((x): x is ShowcaseItem => x !== null);
  }

  async listShares(id: string): Promise<ShareLink[] | null> {
    const r = (await load()).find((x) => x.id === id);
    return r ? splitShares(r.data).shares : null;
  }

  async setShares(id: string, shares: ShareLink[]): Promise<ShareLink[] | null> {
    const rows = await load();
    const row = rows.find((x) => x.id === id);
    if (!row) return null;
    row.data = keepShares(splitShares(row.data).data, shares);
    await save(rows);
    return shares;
  }

  async findShare(token: string) {
    for (const r of await load()) {
      const link = splitShares(r.data).shares.find((x) => x.token === token);
      if (link) return { id: r.id, title: r.title, data: r.data, link };
    }
    return null;
  }

  async ping(): Promise<void> {}

  async listSymbols(): Promise<CustomSymbol[]> {
    return loadSymbols();
  }

  async saveSymbol(symbol: CustomSymbol): Promise<CustomSymbol> {
    const list = await loadSymbols();
    const i = list.findIndex((s) => s.id === symbol.id);
    if (i >= 0) list[i] = symbol;
    else list.push(symbol);
    await saveSymbols(list);
    return symbol;
  }

  async removeSymbol(id: string): Promise<void> {
    await saveSymbols((await loadSymbols()).filter((s) => s.id !== id));
  }

  async symbolUsage(): Promise<Record<string, string[]>> {
    return usageOf((await load()).map((r) => ({ title: r.title, symbols: r.data.symbols })));
  }

  async listShopWorks(): Promise<ShopWork[]> {
    return (await load())
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(toShopWork)
      .filter((x): x is ShopWork => x !== null);
  }

  async getShopSite(): Promise<ShopSite> {
    try {
      return readShopSite(JSON.parse(await fs.readFile(SHOP_SITE, 'utf8')));
    } catch {
      return readShopSite(null);
    }
  }

  async saveShopSite(site: ShopSite): Promise<void> {
    await fs.mkdir(ROOT, { recursive: true });
    const tmp = `${SHOP_SITE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(site, null, 2));
    await fs.rename(tmp, SHOP_SITE);
  }

  async putGalleryPhoto(id: string, photo: PhotoUpload, thumb: PhotoUpload): Promise<void> {
    await fs.mkdir(path.join(PHOTOS, 'shop'), { recursive: true });
    await fs.writeFile(path.join(PHOTOS, safe(galleryPath(id))), photo.bytes);
    await fs.writeFile(path.join(PHOTOS, safe(galleryPath(id, 'thumb'))), thumb.bytes);
  }

  async getGalleryPhoto(id: string, size: PhotoSize = 'full'): Promise<PhotoResult | null> {
    try {
      const bytes = new Uint8Array(await fs.readFile(path.join(PHOTOS, safe(galleryPath(id, size)))));
      return { version: id, bytes, contentType: 'image/jpeg' };
    } catch {
      return null;
    }
  }

  async removeGalleryPhoto(id: string): Promise<void> {
    await Promise.all(['full', 'thumb'].map((s) => fs.rm(path.join(PHOTOS, safe(galleryPath(id, s as PhotoSize))), { force: true })));
  }
}
