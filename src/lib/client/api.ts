import type { Project, ProjectData } from '@/lib/crochet/types';
import type { IssueInput } from '@/lib/schemas';

// 브라우저 → Next API 라우트 클라이언트

export interface ProjectSummary {
  id: string;
  title: string;
  updatedAt: string;
  hasPhoto: boolean;
}

export interface IssueSummary {
  number: number;
  title: string;
  state: 'open' | 'closed';
  url: string;
  createdAt: string;
  comments: number;
  labels: string[];
}

export interface AppConfig {
  storage: 'supabase' | 'file';
  github: { repo: string | null; api: boolean };
  locked: boolean;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (res.status === 401 && typeof window !== 'undefined') {
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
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

export const api = {
  config: () => request<AppConfig>('/api/config'),
  listProjects: () => request<ProjectSummary[]>('/api/projects'),
  getProject: (id: string) => request<Project>(`/api/projects/${id}`),
  createProject: (title: string, data?: ProjectData) => request<Project>('/api/projects', json('POST', { title, data })),
  updateProject: (id: string, patch: { title?: string; data?: ProjectData }) =>
    request<Project>(`/api/projects/${id}`, json('PUT', patch)),
  deleteProject: (id: string) => request<void>(`/api/projects/${id}`, { method: 'DELETE' }),
  uploadPhoto: (id: string, file: Blob) => {
    const form = new FormData();
    form.append('file', file, 'photo.jpg');
    return request<Project>(`/api/projects/${id}/photo`, { method: 'POST', body: form });
  },
  deletePhoto: (id: string) => request<Project>(`/api/projects/${id}/photo`, { method: 'DELETE' }),
  listIssues: () => request<{ repo: string | null; api: boolean; issues: IssueSummary[]; error: string | null }>('/api/issues'),
  createIssue: (input: IssueInput) =>
    request<{ mode: 'created'; issue: IssueSummary } | { mode: 'prefill'; url: string }>('/api/issues', json('POST', input)),
  login: (password: string) => request<{ ok: true }>('/api/auth/login', json('POST', { password })),
  logout: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
};
