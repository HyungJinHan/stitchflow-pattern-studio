import 'server-only';
import type { Project, ProjectData } from '@/lib/crochet/types';
import { hasSupabase } from './env';
import { FileRepository } from './repository.file';
import { SupabaseRepository } from './repository.supabase';

export interface ProjectSummary {
  id: string;
  title: string;
  updatedAt: string;
  hasPhoto: boolean;
}

export interface PhotoResult {
  /** 외부 URL 로 리다이렉트 (Supabase signed URL) */
  redirect?: string;
  bytes?: Uint8Array;
  contentType?: string;
}

/** 저장소 추상화: 운영은 Supabase, 로컬 개발은 파일 */
export interface ProjectRepository {
  readonly kind: 'supabase' | 'file';
  list(): Promise<ProjectSummary[]>;
  get(id: string): Promise<Project | null>;
  create(title: string, data: ProjectData): Promise<Project>;
  update(id: string, patch: { title?: string; data?: ProjectData }): Promise<Project | null>;
  remove(id: string): Promise<void>;
  putPhoto(id: string, bytes: Uint8Array, contentType: string): Promise<void>;
  getPhoto(id: string): Promise<PhotoResult | null>;
  removePhoto(id: string): Promise<void>;
  ping(): Promise<void>;
}

let instance: ProjectRepository | null = null;

export function getRepository(): ProjectRepository {
  if (!instance) instance = hasSupabase() ? new SupabaseRepository() : new FileRepository();
  return instance;
}
