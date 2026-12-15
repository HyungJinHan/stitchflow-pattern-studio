import 'server-only';
import type { IssueInput } from '@/lib/schemas';
import {
  APP_FOOTER,
  inquiryStatus,
  splitAppMark,
  splitAttachments,
  type IssueSummary,
  type IssueThread,
  type ThreadPost,
} from '@/lib/issues';
import { env, hasGithubApi } from './env';

// GitHub Issues 연동
//  - GITHUB_TOKEN + GITHUB_REPO 가 있으면 서버에서 바로 이슈를 등록한다 (토큰은 브라우저로 나가지 않음)
//  - 토큰이 없으면 내용이 채워진 "새 이슈" 페이지 URL 을 돌려준다 (사용자가 GitHub 에서 제출)

const API = 'https://api.github.com';

export const ISSUE_LABELS: Record<IssueInput['kind'], { name: string; prefix: string }> = {
  bug: { name: 'bug', prefix: '[버그]' },
  feature: { name: 'enhancement', prefix: '[기능 요청]' },
  question: { name: 'question', prefix: '[문의]' },
  pattern: { name: 'pattern', prefix: '[도안]' },
};

export type { IssueSummary, IssueThread };

export type CreateIssueResult =
  | { mode: 'created'; issue: IssueSummary }
  | { mode: 'prefill'; url: string };

function headers(): HeadersInit {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'stitchflow',
  };
  if (env.githubToken) h.Authorization = `Bearer ${env.githubToken}`;
  return h;
}

interface GhIssue {
  number: number;
  title: string;
  state: 'open' | 'closed';
  html_url: string;
  created_at: string;
  comments: number;
  labels: ({ name?: string } | string)[];
  pull_request?: unknown;
  body?: string | null;
}

interface GhComment {
  id: number;
  body?: string | null;
  created_at: string;
  issue_url: string;
  user?: { type?: string } | null;
}

/** 앱 글인지 여부만 담은 댓글 (최신순) */
type Brief = { fromApp: boolean; createdAt: string };

const toSummary = (i: GhIssue, recent: Brief[] = []): IssueSummary => ({
  number: i.number,
  title: i.title,
  state: i.state,
  url: i.html_url,
  createdAt: i.created_at,
  comments: i.comments,
  labels: i.labels.map((l) => (typeof l === 'string' ? l : (l.name ?? ''))).filter(Boolean),
  status: inquiryStatus(i.state, recent[0] ?? null),
  lastReplyAt: recent.find((c) => !c.fromApp)?.createdAt ?? null,
});

const isBot = (c: GhComment) => c.user?.type === 'Bot';

function toPost(id: number, body: string | null | undefined, createdAt: string): ThreadPost {
  const { text, fromApp } = splitAppMark(body);
  return { id, ...splitAttachments(text), fromApp, createdAt };
}

function failHint(status: number) {
  return status === 401
    ? ' — GITHUB_TOKEN 이 만료되었거나 잘못되었습니다.'
    : status === 403 || status === 429
      ? ' — 요청 한도 초과일 수 있습니다. GITHUB_TOKEN 을 넣으면 한도가 늘어납니다.'
      : '';
}

async function gh<T>(path: string, what: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}/repos/${env.githubRepo}${path}`, {
    ...init,
    headers: { ...headers(), ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    cache: 'no-store',
  });
  if (res.status === 404) throw Object.assign(new Error(`${what}: 찾을 수 없습니다.`), { status: 404 });
  if (!res.ok) throw new Error(`${what} 실패 (${res.status})${failHint(res.status)}`);
  return (await res.json()) as T;
}

export function githubStatus() {
  return { repo: env.githubRepo || null, api: hasGithubApi() };
}

export async function createIssue(input: IssueInput): Promise<CreateIssueResult> {
  if (!env.githubRepo) throw new Error('GITHUB_REPO 환경변수가 설정되지 않았습니다.');
  const label = ISSUE_LABELS[input.kind];
  const title = `${label.prefix} ${input.title}`;
  const body = `${input.body}${APP_FOOTER}`;

  if (!hasGithubApi()) {
    const q = new URLSearchParams({ title, body, labels: label.name });
    return { mode: 'prefill', url: `https://github.com/${env.githubRepo}/issues/new?${q}` };
  }

  const res = await fetch(`${API}/repos/${env.githubRepo}/issues`, {
    method: 'POST',
    headers: { ...headers(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, body, labels: [label.name] }),
  });
  if (!res.ok) throw new Error(`GitHub 이슈 등록 실패 (${res.status}): ${await res.text()}`);
  return { mode: 'created', issue: toSummary((await res.json()) as GhIssue) };
}

export async function listIssues(limit = 20): Promise<IssueSummary[]> {
  if (!env.githubRepo) return [];
  // GitHub 의 issues API 는 PR 도 함께 돌려주므로 넉넉히 받아 PR 을 거른 뒤 자른다.
  // 캐시하지 않는다: 문의 창은 가끔 열리므로 stale-while-revalidate 캐시면 늘 한 박자 늦은(옛) 목록이 보인다.
  // 상태(답변 대기 · 답변 있음)는 저장소 전체의 최근 댓글 100개로 한 번에 계산한다 (이슈마다 요청하지 않게).
  const [issues, comments] = await Promise.all([
    gh<GhIssue[]>('/issues?state=all&per_page=100', 'GitHub 이슈 조회'),
    gh<GhComment[]>('/issues/comments?sort=created&direction=desc&per_page=100', 'GitHub 댓글 조회').catch(() => []),
  ]);
  const byIssue = new Map<number, Brief[]>();
  for (const c of comments) {
    if (isBot(c)) continue;
    const n = Number(c.issue_url.split('/').pop());
    const list = byIssue.get(n) ?? [];
    list.push({ fromApp: splitAppMark(c.body).fromApp, createdAt: c.created_at });
    byIssue.set(n, list);
  }
  return issues
    .filter((i) => !i.pull_request)
    .slice(0, limit)
    .map((i) => toSummary(i, byIssue.get(i.number)));
}

/** 문의 하나 — 본문과 댓글 전체 (시간순) */
export async function getThread(number: number): Promise<IssueThread> {
  if (!env.githubRepo) throw new Error('GITHUB_REPO 환경변수가 설정되지 않았습니다.');
  const [issue, comments] = await Promise.all([
    gh<GhIssue>(`/issues/${number}`, `문의 #${number} 조회`),
    gh<GhComment[]>(`/issues/${number}/comments?per_page=100`, `문의 #${number} 댓글 조회`),
  ]);
  if (issue.pull_request) throw Object.assign(new Error(`문의 #${number}: 찾을 수 없습니다.`), { status: 404 });
  const posts = comments.filter((c) => !isBot(c)).map((c) => toPost(c.id, c.body, c.created_at));
  const recent = [...posts].reverse().map((p) => ({ fromApp: p.fromApp, createdAt: p.createdAt }));
  return {
    issue: toSummary(issue, recent),
    first: toPost(issue.number, issue.body, issue.created_at),
    comments: posts,
  };
}

/** 앱 사용자의 답글 — 서버 토큰으로 대신 올리고 끝에 앱 표시를 붙인다 */
export async function addComment(number: number, body: string): Promise<ThreadPost> {
  if (!env.githubRepo) throw new Error('GITHUB_REPO 환경변수가 설정되지 않았습니다.');
  if (!hasGithubApi()) throw new Error('GITHUB_TOKEN 이 없어 앱에서 답글을 달 수 없습니다.');
  const issue = await gh<GhIssue>(`/issues/${number}`, `문의 #${number} 조회`);
  if (issue.pull_request) throw Object.assign(new Error(`문의 #${number}: 찾을 수 없습니다.`), { status: 404 });
  if (issue.state === 'closed') throw Object.assign(new Error('해결된 문의에는 답글을 달 수 없어요. 새 문의를 남겨 주세요.'), { status: 409 });
  const c = await gh<GhComment>(`/issues/${number}/comments`, '답글 등록', {
    method: 'POST',
    body: JSON.stringify({ body: `${body.trim()}${APP_FOOTER}` }),
  });
  return toPost(c.id, c.body, c.created_at);
}
