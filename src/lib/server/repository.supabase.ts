import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { toProjectSummary } from '@/lib/crochet/summary';
import type { CustomSymbol, Project, ProjectData } from '@/lib/crochet/types';
import { env } from './env';
import { hasThumb, newPhotoName, photoUrls, photoVersion, thumbPathOf, type PhotoSize } from '@/lib/photo';
import { keepShowcase, splitShowcase, toShopWork, toShowcaseItem, type Showcase, type ShowcaseItem, type ShopWork } from '@/lib/showcase';
import { readShopSite, type ShopSite } from '@/lib/shopSite';
import { keepShares, shareCount, splitShares, type ShareLink } from '@/lib/share';
import { galleryPath, ShopTableMissing, SymbolsTableMissing, usageOf, type PhotoResult, type PhotoUpload, type ProjectRepository, type ProjectSummary } from './repository';

/** Vercel 함수 응답 한도(4.5MB)보다 큰 예전 사진은 signed URL 로 넘긴다 */
const MAX_INLINE_BYTES = 4 * 1024 * 1024;
/** 표가 없을 때 PostgREST 오류 (마이그레이션 0003 전) */
const missingTable = (e: { code?: string } | null) => !!e && (e.code === 'PGRST205' || e.code === '42P01');

const extOf = (type: string) => (type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg');

interface Row {
  id: string;
  title: string;
  data: ProjectData;
  photo_path: string | null;
  updated_at: string;
}

const toProject = (r: Row): Project => {
  const { data: d, showcase } = splitShowcase(r.data);
  const { data } = splitShares(d);
  return { id: r.id, title: r.title, data, ...photoUrls(r.id, r.photo_path), showcase, updatedAt: r.updated_at };
};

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
    return ((data ?? []) as Row[]).map((r) => ({ ...toProjectSummary(toProject(r)), shares: shareCount(r.data) }));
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
    if (patch.data) {
      // 도안 저장은 공방 사이트 설정을 건드리지 않는다 — 저장돼 있던 값을 그대로 붙인다
      const side = await this.sideOf(id);
      patch = { ...patch, data: keepShares(keepShowcase(patch.data, side.showcase), side.shares) };
    }
    const { data: row, error } = await this.db.from('projects').update(patch).eq('id', id).select('*').maybeSingle();
    if (error) throw error;
    return row ? toProject(row as Row) : null;
  }

  async remove(id: string): Promise<void> {
    await this.removePhoto(id).catch(() => undefined);
    const { error } = await this.db.from('projects').delete().eq('id', id);
    if (error) throw error;
  }

  private get bucket() {
    return this.db.storage.from(env.supabaseBucket);
  }

  private async photoPath(id: string): Promise<string | null> {
    const { data, error } = await this.db.from('projects').select('photo_path').eq('id', id).maybeSingle();
    if (error) throw error;
    return data?.photo_path ?? null;
  }

  /** 사진과 (있으면) 썸네일 파일을 지운다 */
  private async removeFiles(path: string | null): Promise<void> {
    if (!path) return;
    await this.bucket.remove(hasThumb(path) ? [path, thumbPathOf(path)] : [path]);
  }

  async putPhoto(id: string, photo: PhotoUpload, thumb?: PhotoUpload): Promise<void> {
    const old = await this.photoPath(id);
    const path = `${id}/${newPhotoName()}.${extOf(photo.contentType)}`;
    const { error } = await this.bucket.upload(path, photo.bytes, { contentType: photo.contentType });
    if (error) throw error;
    // 썸네일이 없으면 원본을 같은 이름의 썸네일로 둔다 (hasThumb 규칙을 지키기 위해)
    const t = thumb ?? photo;
    const { error: e1 } = await this.bucket.upload(thumbPathOf(path), t.bytes, { contentType: t.contentType });
    if (e1) {
      await this.bucket.remove([path]);
      throw e1;
    }
    const { error: e2 } = await this.db
      .from('projects')
      .update({ photo_path: path, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (e2) {
      await this.removeFiles(path);
      throw e2;
    }
    if (old && old !== path) await this.removeFiles(old).catch(() => undefined);
  }

  async getPhoto(id: string, size: PhotoSize = 'full'): Promise<PhotoResult | null> {
    const path = await this.photoPath(id);
    if (!path) return null;
    const version = photoVersion(path);
    const file = size === 'thumb' && hasThumb(path) ? thumbPathOf(path) : path;
    const { data, error } = await this.bucket.download(file);
    if (error) throw error;
    if (data.size > MAX_INLINE_BYTES) {
      const { data: signed, error: e2 } = await this.bucket.createSignedUrl(file, 60 * 10);
      if (e2) throw e2;
      return { version, redirect: signed.signedUrl };
    }
    return { version, bytes: new Uint8Array(await data.arrayBuffer()), contentType: data.type || 'image/jpeg' };
  }

  async removePhoto(id: string): Promise<void> {
    await this.removeFiles(await this.photoPath(id));
    await this.db.from('projects').update({ photo_path: null }).eq('id', id);
  }

  /** 도안 저장이 건드리지 않는 값 (공방 사이트 설정 · 보기 전용 링크) */
  private async sideOf(id: string): Promise<{ showcase: Showcase | null; shares: ShareLink[] }> {
    const { data, error } = await this.db.from('projects').select('showcase:data->showcase,shares:data->shares').eq('id', id).maybeSingle();
    if (error) throw error;
    const r = data as { showcase: Showcase | null; shares: ShareLink[] | null } | null;
    return { showcase: r?.showcase ?? null, shares: r?.shares ?? [] };
  }

  async listShares(id: string): Promise<ShareLink[] | null> {
    const { data, error } = await this.db.from('projects').select('shares:data->shares').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? ((data as { shares: ShareLink[] | null }).shares ?? []) : null;
  }

  async setShares(id: string, shares: ShareLink[]): Promise<ShareLink[] | null> {
    const { data: cur, error } = await this.db.from('projects').select('data').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!cur) return null;
    const data = keepShares(splitShares((cur as { data: ProjectData }).data).data, shares);
    const { error: e2 } = await this.db.from('projects').update({ data }).eq('id', id);
    if (e2) throw e2;
    return shares;
  }

  async findShare(token: string) {
    const { data, error } = await this.db
      .from('projects')
      .select('id,title,data')
      .contains('data', { shares: [{ token }] })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const r = data as { id: string; title: string; data: ProjectData };
    const link = splitShares(r.data).shares.find((x) => x.token === token);
    return link ? { ...r, link } : null;
  }

  async setShowcase(id: string, showcase: Showcase): Promise<Project | null> {
    const { data: cur, error } = await this.db.from('projects').select('data').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!cur) return null;
    const data = keepShowcase(splitShowcase((cur as { data: ProjectData }).data).data, showcase);
    const { data: row, error: e2 } = await this.db.from('projects').update({ data }).eq('id', id).select('*').maybeSingle();
    if (e2) throw e2;
    return row ? toProject(row as Row) : null;
  }

  async listShowcase(): Promise<ShowcaseItem[]> {
    const { data, error } = await this.db
      .from('projects')
      .select('id,title,data,photo_path,updated_at')
      .eq('data->showcase->>on', 'true')
      .not('photo_path', 'is', null)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return ((data ?? []) as Row[])
      .map((r) => toShowcaseItem({ id: r.id, title: r.title, data: r.data, photo: r.photo_path, updatedAt: r.updated_at }))
      .filter((x): x is ShowcaseItem => x !== null);
  }

  async ping(): Promise<void> {
    const { error } = await this.db.from('projects').select('id', { head: true, count: 'exact' });
    if (error) throw error;
  }

  async listSymbols(): Promise<CustomSymbol[]> {
    const { data, error } = await this.db.from('custom_symbols').select('data').order('created_at', { ascending: true });
    if (missingTable(error)) throw new SymbolsTableMissing();
    if (error) throw error;
    return ((data ?? []) as { data: CustomSymbol }[]).map((r) => r.data);
  }

  async saveSymbol(symbol: CustomSymbol): Promise<CustomSymbol> {
    const { error } = await this.db.from('custom_symbols').upsert({ id: symbol.id, data: symbol });
    if (missingTable(error)) throw new SymbolsTableMissing();
    if (error) throw error;
    return symbol;
  }

  async removeSymbol(id: string): Promise<void> {
    const { error } = await this.db.from('custom_symbols').delete().eq('id', id);
    if (missingTable(error)) throw new SymbolsTableMissing();
    if (error) throw error;
  }

  async symbolUsage(): Promise<Record<string, string[]>> {
    const { data, error } = await this.db.from('projects').select('title, symbols:data->symbols');
    if (error) throw error;
    return usageOf((data ?? []) as { title: string; symbols: { id: string }[] | null }[]);
  }

  async listShopWorks(): Promise<ShopWork[]> {
    const { data, error } = await this.db
      .from('projects')
      .select('id,title,data,photo_path,updated_at')
      .not('photo_path', 'is', null)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return ((data ?? []) as Row[])
      .map((r) => toShopWork({ id: r.id, title: r.title, data: r.data, photo: r.photo_path, updatedAt: r.updated_at }))
      .filter((x): x is ShopWork => x !== null);
  }

  async getShopSite(): Promise<ShopSite> {
    const { data, error } = await this.db.from('shop_site').select('data').eq('key', 'site').maybeSingle();
    if (error && !missingTable(error)) throw error;
    return readShopSite(data?.data);
  }

  async saveShopSite(site: ShopSite): Promise<void> {
    const { error } = await this.db.from('shop_site').upsert({ key: 'site', data: site });
    if (missingTable(error)) throw new ShopTableMissing();
    if (error) throw error;
  }

  async putGalleryPhoto(id: string, photo: PhotoUpload, thumb: PhotoUpload): Promise<void> {
    const { error } = await this.bucket.upload(galleryPath(id), photo.bytes, { contentType: photo.contentType });
    if (error) throw error;
    const { error: e1 } = await this.bucket.upload(galleryPath(id, 'thumb'), thumb.bytes, { contentType: thumb.contentType });
    if (e1) {
      await this.bucket.remove([galleryPath(id)]);
      throw e1;
    }
  }

  async getGalleryPhoto(id: string, size: PhotoSize = 'full'): Promise<PhotoResult | null> {
    const { data, error } = await this.bucket.download(galleryPath(id, size));
    if (error) return null;
    return { version: id, bytes: new Uint8Array(await data.arrayBuffer()), contentType: 'image/jpeg' };
  }

  async removeGalleryPhoto(id: string): Promise<void> {
    await this.bucket.remove([galleryPath(id), galleryPath(id, 'thumb')]);
  }
}
