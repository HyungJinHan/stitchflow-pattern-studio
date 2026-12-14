import 'server-only';
import type { IssueInput } from '@/lib/schemas';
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

export interface IssueSummary {
  number: number;
  title: string;
  state: 'open' | 'closed';
  url: string;
  createdAt: string;
  comments: number;
  labels: string[];
}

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
}

const toSummary = (i: GhIssue): IssueSummary => ({
  number: i.number,
  title: i.title,
  state: i.state,
  url: i.html_url,
  createdAt: i.created_at,
  comments: i.comments,
  labels: i.labels.map((l) => (typeof l === 'string' ? l : (l.name ?? ''))).filter(Boolean),
});

export function githubStatus() {
  return { repo: env.githubRepo || null, api: hasGithubApi() };
}

export async function createIssue(input: IssueInput): Promise<CreateIssueResult> {
  if (!env.githubRepo) throw new Error('GITHUB_REPO 환경변수가 설정되지 않았습니다.');
  const label = ISSUE_LABELS[input.kind];
  const title = `${label.prefix} ${input.title}`;
  const body = `${input.body}\n\n---\n_뜨개노트 앱에서 등록됨_`;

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
  const res = await fetch(`${API}/repos/${env.githubRepo}/issues?state=all&per_page=100`, {
    headers: headers(),
    cache: 'no-store',
  });
  if (!res.ok) {
    const hint =
      res.status === 401
        ? ' — GITHUB_TOKEN 이 만료되었거나 잘못되었습니다.'
        : res.status === 403 || res.status === 429
          ? ' — 요청 한도 초과일 수 있습니다. GITHUB_TOKEN 을 넣으면 한도가 늘어납니다.'
          : '';
    throw new Error(`GitHub 이슈 조회 실패 (${res.status})${hint}`);
  }
  return ((await res.json()) as GhIssue[])
    .filter((i) => !i.pull_request)
    .slice(0, limit)
    .map(toSummary);
}
