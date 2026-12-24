import 'server-only';
import type { ProjectSummary } from '@/lib/crochet/summary';
import type { CustomSymbol, Project, ProjectData } from '@/lib/crochet/types';
import type { PhotoSize } from '@/lib/photo';
import type { Showcase, ShowcaseItem, ShopWork } from '@/lib/showcase';
import type { ShopSite } from '@/lib/shopSite';
import type { ShareLink } from '@/lib/share';
import { hasSupabase } from './env';
import { FileRepository } from './repository.file';
import { SupabaseRepository } from './repository.supabase';

export type { ProjectSummary };

export interface PhotoResult {
  /** 지금 사진의 버전 (주소의 ?v= 와 비교해 캐시 여부를 정한다) */
  version: string;
  /** 외부 URL 로 리다이렉트 (Supabase signed URL — 응답 크기 한도를 넘는 예전 큰 사진) */
  redirect?: string;
  bytes?: Uint8Array;
  contentType?: string;
}

export interface PhotoUpload {
  bytes: Uint8Array;
  contentType: string;
}

/** 저장소 추상화: 운영은 Supabase, 로컬 개발은 파일 */
export interface ProjectRepository {
  readonly kind: 'supabase' | 'file';
  list(): Promise<ProjectSummary[]>;
  get(id: string): Promise<Project | null>;
  create(title: string, data: ProjectData): Promise<Project>;
  update(id: string, patch: { title?: string; data?: ProjectData }): Promise<Project | null>;
  remove(id: string): Promise<void>;
  /** 새 이름으로 저장하고 예전 사진·썸네일은 지운다 */
  putPhoto(id: string, photo: PhotoUpload, thumb?: PhotoUpload): Promise<void>;
  /** size='thumb' 인데 썸네일이 없으면 원본을 준다 */
  getPhoto(id: string, size?: PhotoSize): Promise<PhotoResult | null>;
  removePhoto(id: string): Promise<void>;
  /** 공방 사이트에 보이기 켜고 끄기 · 짧은 소개 */
  setShowcase(id: string, showcase: Showcase): Promise<Project | null>;
  /** 공방 사이트에 나갈 작품 (켰고 사진이 있는 것, 최근 고친 순) */
  listShowcase(): Promise<ShowcaseItem[]>;
  /** 보기 전용 링크 목록 (작품이 없으면 null) */
  listShares(id: string): Promise<ShareLink[] | null>;
  /** 보기 전용 링크 목록을 통째로 바꾼다 (도안 저장과 따로) */
  setShares(id: string, shares: ShareLink[]): Promise<ShareLink[] | null>;
  /** 열쇠로 링크와 작품 찾기 — data 는 저장된 그대로(링크 목록 포함) */
  findShare(token: string): Promise<{ id: string; title: string; data: ProjectData; link: ShareLink } | null>;
  ping(): Promise<void>;
  /** 내 기호 목록 (만든 순) — 모든 작품에서 쓴다 */
  listSymbols(): Promise<CustomSymbol[]>;
  /** 내 기호 만들기 · 고치기 (같은 id 면 덮어쓴다) */
  saveSymbol(symbol: CustomSymbol): Promise<CustomSymbol>;
  removeSymbol(id: string): Promise<void>;
  /** 내 기호마다 그 기호를 쓰는 작품 제목 (저장된 작품의 복사본 기준) */
  symbolUsage(): Promise<Record<string, string[]>>;
  /** 공방 관리 «공개 작품» — 완성 사진이 있는 작품 모두 (최근 고친 순) */
  listShopWorks(): Promise<ShopWork[]>;
  /** 공방 사이트 설정 — 저장된 게 없거나 표가 없으면 기본값 (공방 화면이 늘 그려지게) */
  getShopSite(): Promise<ShopSite>;
  /** 표가 없으면 ShopTableMissing */
  saveShopSite(site: ShopSite): Promise<void>;
  /** 공방 사진 파일 (id = «g-…», JPEG). 목록(gallery)에 넣는 건 saveShopSite 가 한다 */
  putGalleryPhoto(id: string, photo: PhotoUpload, thumb: PhotoUpload): Promise<void>;
  getGalleryPhoto(id: string, size?: PhotoSize): Promise<PhotoResult | null>;
  removeGalleryPhoto(id: string): Promise<void>;
}

/** DB 에 공방 설정 표가 아직 없을 때 (마이그레이션 0004 전) */
export class ShopTableMissing extends Error {
  constructor() {
    super('shopTableMissing');
  }
}

/** 공방 사진 파일 경로 (작품 사진과 같은 저장소의 shop/ 폴더) */
export const galleryPath = (id: string, size: PhotoSize = 'full') => `shop/${id}${size === 'thumb' ? '-thumb' : ''}.jpg`;

/** DB 에 내 기호 표가 아직 없을 때 (마이그레이션 0003 전) */
export class SymbolsTableMissing extends Error {
  constructor() {
    super('symbolsTableMissing');
  }
}

/** 작품 복사본(symbols)으로 쓰는 곳을 센다 */
export function usageOf(rows: { title: string; symbols?: { id: string }[] | null }[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const r of rows) for (const s of r.symbols ?? []) (out[s.id] ??= []).push(r.title);
  return out;
}

let instance: ProjectRepository | null = null;

export function getRepository(): ProjectRepository {
  if (!instance) instance = hasSupabase() ? new SupabaseRepository() : new FileRepository();
  return instance;
}
