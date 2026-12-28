import 'server-only';
import type { IssueInput } from '@/lib/schemas';
import {
  APP_FOOTER,
  inquiryStatus,
  splitAttachments,
  splitAuthor,
  type IssueSummary,
  type IssueThread,
  type ThreadPost,
} from '@/lib/issues';
import { env, hasGithubApi } from './env';
import { githubBotLogin, githubHeaders, hasGithubApp } from './githubAuth';

// GitHub Issues 연동
//  - 봇(GITHUB_APP_ID + GITHUB_APP_PRIVATE_KEY) 또는 GITHUB_TOKEN 이 있으면 서버에서 바로 이슈를 등록한다 (키는 브라우저로 나가지 않음)
//  - 봇으로 올린 글은 봇 이름으로 구분되므로 끝에 앱 표시를 붙이지 않는다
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
  user?: { login?: string; type?: string } | null;
}

interface GhComment {
  id: number;
  body?: string | null;
  created_at: string;
  issue_url: string;
  user?: { login?: string; type?: string } | null;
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

/** 다른 봇(배포 알림 등) 댓글은 문의 대화에서 뺀다 — 우리 봇 글은 남긴다 */
const isOtherBot = (c: GhComment, bot: string | null) => c.user?.type === 'Bot' && c.user?.login !== bot;

function toPost(id: number, post: { body?: string | null; user?: { login?: string } | null }, createdAt: string, bot: string | null): ThreadPost {
  const { text, fromApp } = splitAuthor({ body: post.body, login: post.user?.login }, bot);
  return { id, ...splitAttachments(text), fromApp, createdAt };
}

/** 앱 글 끝 표시 — 봇이면 이름으로 구분되니 붙이지 않는다 */
const appFooter = () => (hasGithubApp() ? '' : APP_FOOTER);

function failHint(status: number) {
  return status === 401
    ? '. GITHUB_TOKEN(또는 봇 키)이 만료되었거나 잘못되었습니다.'
    : status === 403 || status === 429
      ? '. 요청 한도를 넘었을 수 있습니다. GITHUB_TOKEN 을 넣으면 한도가 늘어납니다.'
      : '';
}

async function gh<T>(path: string, what: string, init: RequestInit = {}): Promise<T> {
  // «/search/…» 만 저장소 주소 밖에 있다
  const res = await fetch(path.startsWith('/search/') ? `${API}${path}` : `${API}/repos/${env.githubRepo}${path}`, {
    ...init,
    headers: { ...(await githubHeaders()), ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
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
  const body = `${input.body}${appFooter()}`;

  if (!hasGithubApi()) {
    const q = new URLSearchParams({ title, body, labels: label.name });
    return { mode: 'prefill', url: `https://github.com/${env.githubRepo}/issues/new?${q}` };
  }

  const res = await fetch(`${API}/repos/${env.githubRepo}/issues`, {
    method: 'POST',
    headers: { ...(await githubHeaders()), 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, body, labels: [label.name] }),
  });
  if (!res.ok) {
    console.error('GitHub 이슈 등록 실패', res.status, await res.text());
    throw new Error(`GitHub 이슈 등록 실패 (${res.status})${failHint(res.status)}`);
  }
  return { mode: 'created', issue: toSummary((await res.json()) as GhIssue) };
}

/**
 * 최근 문의 limit 개 + 그보다 오래됐어도 아직 진행 중인 문의 (최신순).
 * GitHub 의 issues API 는 PR 도 함께 돌려줘서, 배포(PR)가 잦으면 최근 100개 안에 문의가 거의 안 남는다.
 * 그래서 문의만 돌려주는 검색 API 로 찾는다. 검색에는 방금 쓴 문의가 몇 초 늦게 나오므로 최근 목록도 함께 받아 합친다.
 */
export async function listIssues(limit = 20): Promise<IssueSummary[]> {
  if (!env.githubRepo) return [];
  // 캐시하지 않는다: 문의 창은 가끔 열리므로 stale-while-revalidate 캐시면 늘 한 박자 늦은(옛) 목록이 보인다.
  // 상태(답변 대기 · 답변 있음)는 저장소 전체의 최근 댓글 100개로 한 번에 계산한다 (이슈마다 요청하지 않게).
  const q = encodeURIComponent(`repo:${env.githubRepo} is:issue`);
  const [recent, found, comments, bot] = await Promise.all([
    gh<GhIssue[]>('/issues?state=all&per_page=100', 'GitHub 이슈 조회'),
    gh<{ items: GhIssue[] }>(`/search/issues?q=${q}&sort=created&order=desc&per_page=100`, 'GitHub 문의 찾기').then(
      (r) => r.items,
      () => [],
    ),
    gh<GhComment[]>('/issues/comments?sort=created&direction=desc&per_page=100', 'GitHub 댓글 조회').catch(() => []),
    githubBotLogin(),
  ]);
  const byNumber = new Map([...found, ...recent].filter((i) => !i.pull_request).map((i) => [i.number, i]));
  const issues = [...byNumber.values()].sort((a, b) => b.number - a.number).filter((i, at) => at < limit || i.state === 'open');

  const byIssue = new Map<number, Brief[]>();
  const add = (n: number, c: GhComment) => {
    if (isOtherBot(c, bot)) return;
    const list = byIssue.get(n) ?? [];
    list.push({ fromApp: splitAuthor({ body: c.body, login: c.user?.login }, bot).fromApp, createdAt: c.created_at });
    byIssue.set(n, list);
  };
  for (const c of comments) add(Number(c.issue_url.split('/').pop()), c);
  // 배포 알림 댓글에 밀려 최근 댓글 100개에 없는 진행 중 문의는 따로 받는다 — 답변했는데 «답변 대기» 로 보이지 않게
  await Promise.all(
    issues
      .filter((i) => i.state === 'open' && i.comments > 0 && !byIssue.has(i.number))
      .map((i) =>
        gh<GhComment[]>(`/issues/${i.number}/comments?per_page=100`, `문의 #${i.number} 댓글 조회`)
          .then((list) => list.reverse().forEach((c) => add(i.number, c)))
          .catch(() => undefined),
      ),
  );
  return issues.map((i) => toSummary(i, byIssue.get(i.number)));
}

/** 문의 하나 — 본문과 댓글 전체 (시간순) */
export async function getThread(number: number): Promise<IssueThread> {
  if (!env.githubRepo) throw new Error('GITHUB_REPO 환경변수가 설정되지 않았습니다.');
  const [issue, comments, bot] = await Promise.all([
    gh<GhIssue>(`/issues/${number}`, `문의 #${number} 조회`),
    gh<GhComment[]>(`/issues/${number}/comments?per_page=100`, `문의 #${number} 댓글 조회`),
    githubBotLogin(),
  ]);
  if (issue.pull_request) throw Object.assign(new Error(`문의 #${number}: 찾을 수 없습니다.`), { status: 404 });
  const posts = comments.filter((c) => !isOtherBot(c, bot)).map((c) => toPost(c.id, c, c.created_at, bot));
  const recent = [...posts].reverse().map((p) => ({ fromApp: p.fromApp, createdAt: p.createdAt }));
  return {
    issue: toSummary(issue, recent),
    first: toPost(issue.number, issue, issue.created_at, bot),
    comments: posts,
  };
}

/** 앱 사용자의 답글 — 봇(또는 서버 토큰)으로 대신 올린다. 토큰일 때만 끝에 앱 표시 */
export async function addComment(number: number, body: string): Promise<ThreadPost> {
  if (!env.githubRepo) throw new Error('GITHUB_REPO 환경변수가 설정되지 않았습니다.');
  if (!hasGithubApi()) throw new Error('GitHub 봇 · 토큰이 없어 앱에서 답글을 달 수 없습니다.');
  const issue = await gh<GhIssue>(`/issues/${number}`, `문의 #${number} 조회`);
  if (issue.pull_request) throw Object.assign(new Error(`문의 #${number}: 찾을 수 없습니다.`), { status: 404 });
  if (issue.state === 'closed') throw Object.assign(new Error('해결된 문의에는 답글을 달 수 없어요. 새 문의를 남겨 주세요.'), { status: 409 });
  const c = await gh<GhComment>(`/issues/${number}/comments`, '답글 등록', {
    method: 'POST',
    body: JSON.stringify({ body: `${body.trim()}${appFooter()}` }),
  });
  return toPost(c.id, c, c.created_at, await githubBotLogin());
}
