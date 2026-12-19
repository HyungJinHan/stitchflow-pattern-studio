import 'server-only';
import type { ProjectSummary } from '@/lib/crochet/summary';
import type { Project, ProjectData } from '@/lib/crochet/types';
import type { PhotoSize } from '@/lib/photo';
import type { Showcase, ShowcaseItem } from '@/lib/showcase';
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
  ping(): Promise<void>;
}

let instance: ProjectRepository | null = null;

export function getRepository(): ProjectRepository {
  if (!instance) instance = hasSupabase() ? new SupabaseRepository() : new FileRepository();
  return instance;
}
