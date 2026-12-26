import { generateKeyPairSync } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

// GitHub API 를 흉내 내는 가짜 fetch — 봇(GitHub App) 인증 흐름과 글쓴이 구분을 확인한다
const BOT = 'stitchflow-note[bot]';
const calls: { url: string; method: string; auth: string; body?: unknown }[] = [];

let searchDown = false;
const issue = (number: number, more: object = {}) => ({ number, title: `문의 ${number}`, state: 'open', html_url: 'u', created_at: 't', comments: 0, labels: [], user: { login: BOT, type: 'Bot' }, ...more });

function fakeFetch(url: string, init: RequestInit = {}) {
  const method = init.method ?? 'GET';
  const auth = String((init.headers as Record<string, string>)?.Authorization ?? '');
  calls.push({ url, method, auth, body: init.body ? JSON.parse(String(init.body)) : undefined });
  const json = (v: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(v), { status }));
  const path = url.replace('https://api.github.com', '');
  if (path === '/repos/o/r/installation') return json({ id: 7 });
  if (path === '/app/installations/7/access_tokens') return json({ token: 'inst-token', expires_at: new Date(Date.now() + 3600e3).toISOString() });
  if (path === '/app') return json({ slug: 'stitchflow-note' });
  if (path === '/repos/o/r/issues' && method === 'POST')
    return json({ number: 80, title: 'x', state: 'open', html_url: 'u', created_at: 't', comments: 0, labels: [], user: { login: BOT, type: 'Bot' }, body: (init.body && JSON.parse(String(init.body)).body) || '' }, 201);
  if (path === '/repos/o/r/issues/80') return json({ number: 80, title: 'x', state: 'open', html_url: 'u', created_at: 't0', comments: 3, labels: [], user: { login: BOT, type: 'Bot' }, body: '처음 문의' });
  if (path.startsWith('/repos/o/r/issues/80/comments'))
    return json([
      { id: 1, body: '답변이에요', created_at: 't1', issue_url: '.../80', user: { login: 'HyungJinHan', type: 'User' } },
      { id: 2, body: '배포됨', created_at: 't2', issue_url: '.../80', user: { login: 'vercel[bot]', type: 'Bot' } },
      { id: 3, body: '고마워요', created_at: 't3', issue_url: '.../80', user: { login: BOT, type: 'Bot' } },
    ]);
  // 문의 목록: 최근 100개는 거의 배포(PR)이고, 문의는 검색에서만 다 나온다
  if (path.startsWith('/repos/o/r/issues?state=all')) return json([issue(300), ...Array.from({ length: 99 }, (_, i) => ({ ...issue(299 - i), pull_request: {} }))]);
  if (path.startsWith('/search/issues')) {
    if (searchDown) return json({ message: 'rate limit' }, 403);
    return json({ items: Array.from({ length: 30 }, (_, i) => issue(150 - i, 150 - i === 122 ? { state: 'open', comments: 1 } : { state: 'closed' })) });
  }
  if (path.startsWith('/repos/o/r/issues/comments')) return json([]);
  if (path.startsWith('/repos/o/r/issues/122/comments')) return json([{ id: 9, body: '답변', created_at: 't9', issue_url: '.../122', user: { login: 'HyungJinHan', type: 'User' } }]);
  return json({ message: 'not found' }, 404);
}

describe('GitHub 봇(GitHub App)으로 문의 주고받기', () => {
  beforeEach(() => {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    vi.stubEnv('GITHUB_REPO', 'o/r');
    vi.stubEnv('GITHUB_APP_ID', '123');
    vi.stubEnv('GITHUB_APP_PRIVATE_KEY', privateKey.export({ type: 'pkcs1', format: 'pem' }).toString());
    vi.stubEnv('GITHUB_TOKEN', 'personal-token');
    vi.stubGlobal('fetch', vi.fn(fakeFetch));
    vi.resetModules();
    calls.length = 0;
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('봇 설치 토큰으로 이슈를 올리고, 끝에 앱 표시를 붙이지 않는다', async () => {
    const { createIssue } = await import('./github');
    const res = await createIssue({ kind: 'question', title: '부호', body: '하나 더' });
    expect(res.mode).toBe('created');
    const post = calls.find((c) => c.url.endsWith('/repos/o/r/issues') && c.method === 'POST')!;
    expect(post.auth).toBe('Bearer inst-token'); // 개인 토큰이 아니라 봇 토큰
    expect(post.body).toEqual({ title: '[문의] 부호', body: '하나 더', labels: ['question'] });
  });

  it('봇 글은 앱 사용자, 형진님 글은 개발자 답변, 다른 봇 글은 뺀다', async () => {
    const { getThread } = await import('./github');
    const t = await getThread(80);
    expect(t.first.fromApp).toBe(true);
    expect(t.comments.map((c) => [c.text, c.fromApp])).toEqual([
      ['답변이에요', false],
      ['고마워요', true],
    ]);
    expect(t.issue.status).toBe('waiting'); // 마지막 글이 앱 사용자 → 답변 대기
  });

  it('설치 토큰은 다시 받지 않고 재사용한다', async () => {
    const { getThread } = await import('./github');
    await getThread(80);
    await getThread(80);
    expect(calls.filter((c) => c.url.endsWith('/access_tokens')).length).toBe(1);
  });

  it('문의 목록은 PR 에 밀리지 않고 최근 20개, 오래된 진행 중 문의까지 보인다', async () => {
    const { listIssues } = await import('./github');
    const list = await listIssues();
    // 방금 쓴 문의(300)는 검색에 아직 없어도 맨 앞에
    expect(list.map((i) => i.number)).toEqual([300, ...Array.from({ length: 19 }, (_, i) => 150 - i), 122]);
    // 최근 댓글에 없던 오래된 문의도 답변이 있으면 «답변 있음»
    expect(list.at(-1)).toMatchObject({ status: 'answered', lastReplyAt: 't9' });
  });

  it('검색이 막혀도 최근 목록의 문의는 보인다', async () => {
    searchDown = true;
    const { listIssues } = await import('./github');
    expect((await listIssues()).map((i) => i.number)).toEqual([300]);
    searchDown = false;
  });
});
