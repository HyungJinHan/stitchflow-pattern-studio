import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { toProjectSummary } from '@/lib/crochet/summary';
import type { Project, ProjectData } from '@/lib/crochet/types';
import { env } from './env';
import type { PhotoResult, ProjectRepository, ProjectSummary } from './repository';

interface Row {
  id: string;
  title: string;
  data: ProjectData;
  photo_path: string | null;
  updated_at: string;
}

const toProject = (r: Row): Project => ({
  id: r.id,
  title: r.title,
  data: r.data,
  photoUrl: r.photo_path ? `/api/projects/${r.id}/photo?v=${encodeURIComponent(r.updated_at)}` : null,
  updatedAt: r.updated_at,
});

/**
 * Supabase(Postgres) 저장소.
 * service_role 키는 서버에서만 사용하며, 테이블은 RLS 로 잠겨 있어 anon 키로는 접근할 수 없다.
 */
export class SupabaseRepository implements ProjectRepository {
  readonly kind = 'supabase' as const;
  private db: SupabaseClient;

  constructor() {
    this.db = createClient(env.supabaseUrl, env.supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async list(): Promise<ProjectSummary[]> {
    const { data, error } = await this.db
      .from('projects')
      .select('id,title,data,updated_at,photo_path')
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return ((data ?? []) as Row[]).map((r) => toProjectSummary(toProject(r)));
  }

  async get(id: string): Promise<Project | null> {
    const { data, error } = await this.db.from('projects').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? toProject(data as Row) : null;
  }

  async create(title: string, data: ProjectData): Promise<Project> {
    const { data: row, error } = await this.db.from('projects').insert({ title, data }).select('*').single();
    if (error) throw error;
    return toProject(row as Row);
  }

  async update(id: string, patch: { title?: string; data?: ProjectData }): Promise<Project | null> {
    const { data: row, error } = await this.db.from('projects').update(patch).eq('id', id).select('*').maybeSingle();
    if (error) throw error;
    return row ? toProject(row as Row) : null;
  }

  async remove(id: string): Promise<void> {
    await this.removePhoto(id).catch(() => undefined);
    const { error } = await this.db.from('projects').delete().eq('id', id);
    if (error) throw error;
  }

  async putPhoto(id: string, bytes: Uint8Array, contentType: string): Promise<void> {
    const path = `${id}/cover`;
    const { error } = await this.db.storage
      .from(env.supabaseBucket)
      .upload(path, bytes, { contentType, upsert: true });
    if (error) throw error;
    const { error: e2 } = await this.db
      .from('projects')
      .update({ photo_path: path, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (e2) throw e2;
  }

  async getPhoto(id: string): Promise<PhotoResult | null> {
    const { data } = await this.db.from('projects').select('photo_path').eq('id', id).maybeSingle();
    if (!data?.photo_path) return null;
    const { data: signed, error } = await this.db.storage.from(env.supabaseBucket).createSignedUrl(data.photo_path, 60 * 10);
    if (error) throw error;
    return { redirect: signed.signedUrl };
  }

  async removePhoto(id: string): Promise<void> {
    const { data } = await this.db.from('projects').select('photo_path').eq('id', id).maybeSingle();
    if (data?.photo_path) await this.db.storage.from(env.supabaseBucket).remove([data.photo_path]);
    await this.db.from('projects').update({ photo_path: null }).eq('id', id);
  }

  async ping(): Promise<void> {
    const { error } = await this.db.from('projects').select('id', { head: true, count: 'exact' });
    if (error) throw error;
  }
}
