import type { ProjectSummary } from '@/lib/crochet/summary';
import type { CustomSymbol, Project, ProjectData } from '@/lib/crochet/types';
import type { IssueInput } from '@/lib/schemas';

// 브라우저 → Next API 라우트 클라이언트

export type { ProjectSummary };

import type { IssueSummary, IssueThread, ThreadPost } from '@/lib/issues';
import type { ShareLink } from '@/lib/share';

export type { IssueSummary, IssueThread, ThreadPost };

export interface AppConfig {
  storage: 'supabase' | 'file';
  github: { repo: string | null; api: boolean };
}

export interface Me {
  username: string | null;
  mustChangePassword: boolean;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  // 세션이 끝났거나 비밀번호 변경이 필요하면 해당 화면으로 (로그인·변경 API 자체의 실패는 화면에 보여 준다)
  if (typeof window !== 'undefined' && !url.startsWith('/api/auth/')) {
    if (res.status === 401) window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    if (res.status === 403) window.location.href = '/account/password';
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, (body as { error?: string }).error ?? `요청 실패 (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** 내 기호 목록 + 기호마다 쓰는 작품 제목 · DB 표 준비 여부 */
export interface SymbolLibrary {
  symbols: CustomSymbol[];
  usage: Record<string, string[]>;
  setup: boolean;
}

export const api = {
  listSymbols: () => request<SymbolLibrary>('/api/symbols'),
  createSymbol: (s: CustomSymbol) => request<CustomSymbol>('/api/symbols', json('POST', s)),
  updateSymbol: (s: CustomSymbol) => request<CustomSymbol>(`/api/symbols/${s.id}`, json('PUT', s)),
  deleteSymbol: (id: string) => request<void>(`/api/symbols/${id}`, { method: 'DELETE' }),
  config: () => request<AppConfig>('/api/config'),
  listProjects: () => request<ProjectSummary[]>('/api/projects'),
  getProject: (id: string) => request<Project>(`/api/projects/${id}`),
  createProject: (title: string, data?: ProjectData) => request<Project>('/api/projects', json('POST', { title, data })),
  updateProject: (id: string, patch: { title?: string; data?: ProjectData }) =>
    request<Project>(`/api/projects/${id}`, json('PUT', patch)),
  deleteProject: (id: string) => request<void>(`/api/projects/${id}`, { method: 'DELETE' }),
  uploadPhoto: (id: string, file: Blob, thumb?: Blob) => {
    const form = new FormData();
    form.append('file', file, 'photo.jpg');
    if (thumb) form.append('thumb', thumb, 'thumb.jpg');
    return request<Project>(`/api/projects/${id}/photo`, { method: 'POST', body: form });
  },
  setShowcase: (id: string, showcase: { on: boolean; intro: string }) =>
    request<Project>(`/api/projects/${id}/showcase`, json('PUT', showcase)),
  listShares: (id: string) => request<ShareLink[]>(`/api/projects/${id}/shares`),
  createShare: (id: string, input: { name: string; info: boolean }) => request<ShareLink[]>(`/api/projects/${id}/shares`, json('POST', input)),
  updateShare: (id: string, token: string, patch: { name?: string; on?: boolean; info?: boolean; renew?: boolean }) =>
    request<ShareLink[]>(`/api/projects/${id}/shares/${token}`, json('PATCH', patch)),
  deleteShare: (id: string, token: string) => request<ShareLink[]>(`/api/projects/${id}/shares/${token}`, { method: 'DELETE' }),
  deletePhoto: (id: string) => request<Project>(`/api/projects/${id}/photo`, { method: 'DELETE' }),
  listIssues: () => request<{ repo: string | null; api: boolean; issues: IssueSummary[]; error: string | null }>('/api/issues'),
  createIssue: (input: IssueInput) =>
    request<{ mode: 'created'; issue: IssueSummary } | { mode: 'prefill'; url: string }>('/api/issues', json('POST', input)),
  getIssue: (n: number) => request<IssueThread>(`/api/issues/${n}`),
  addComment: (n: number, body: string) => request<ThreadPost>(`/api/issues/${n}/comments`, json('POST', { body })),
  login: (username: string, password: string) =>
    request<{ ok: true; mustChangePassword: boolean }>('/api/auth/login', json('POST', { username, password })),
  changePassword: (current: string, next: string) =>
    request<{ ok: true }>('/api/auth/password', json('POST', { current, next })),
  me: () => request<Me>('/api/auth/me'),
  logout: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
};
