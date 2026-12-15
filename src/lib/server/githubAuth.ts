import 'server-only';
import { appJwt } from './appJwt';
import { env } from './env';

// GitHub 인증 — 봇(GitHub App)이 설정돼 있으면 봇으로, 아니면 개인 토큰(GITHUB_TOKEN)으로 (12-15 형진님)
//  - 봇으로 올린 글은 «<앱 이름>[bot]» 이름으로 보여, 앱 사용자 글과 형진님 답변이 이름만으로 나뉜다.
//  - 설치 토큰은 1시간짜리라 서버 메모리에 두고 만료 5분 전까지 다시 쓴다.

const API = 'https://api.github.com';
const BASE = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'stitchflow' };

export const hasGithubApp = () => Boolean(env.githubAppId && env.githubAppPrivateKey && env.githubRepo);

let cached: { token: string; expiresAt: number } | null = null;
/** 동시에 들어온 요청이 토큰을 따로 받지 않게, 받는 중인 요청을 함께 기다린다 */
let pending: Promise<string> | null = null;
let botLogin: Promise<string> | null = null;

async function asApp<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { ...BASE, Authorization: `Bearer ${appJwt(env.githubAppId, env.githubAppPrivateKey)}` },
    cache: 'no-store',
  });
  if (!res.ok) {
    const hint =
      res.status === 404
        ? ' — 봇이 이 저장소에 설치돼 있는지 확인해 주세요.'
        : res.status === 401
          ? ' — GITHUB_APP_ID 또는 GITHUB_APP_PRIVATE_KEY 가 잘못되었습니다.'
          : '';
    throw new Error(`GitHub 봇 인증 실패 (${res.status})${hint}`);
  }
  return (await res.json()) as T;
}

async function fetchInstallationToken(): Promise<string> {
  const inst = await asApp<{ id: number }>(`/repos/${env.githubRepo}/installation`);
  const t = await asApp<{ token: string; expires_at: string }>(`/app/installations/${inst.id}/access_tokens`, { method: 'POST' });
  cached = { token: t.token, expiresAt: Date.parse(t.expires_at) };
  return t.token;
}

function installationToken(): Promise<string> {
  if (cached && cached.expiresAt - Date.now() > 5 * 60 * 1000) return Promise.resolve(cached.token);
  pending ??= fetchInstallationToken().finally(() => {
    pending = null;
  });
  return pending;
}

/** 봇 계정 이름 «<앱 slug>[bot]» — 봇을 안 쓰면 null */
export async function githubBotLogin(): Promise<string | null> {
  if (!hasGithubApp()) return null;
  botLogin ??= asApp<{ slug: string }>('/app').then((a) => `${a.slug}[bot]`);
  try {
    return await botLogin;
  } catch (e) {
    botLogin = null; // 실패는 기억하지 않고 다음에 다시 묻는다
    throw e;
  }
}

/** GitHub API 요청 헤더 (인증 포함) */
export async function githubHeaders(): Promise<Record<string, string>> {
  if (hasGithubApp()) return { ...BASE, Authorization: `Bearer ${await installationToken()}` };
  return env.githubToken ? { ...BASE, Authorization: `Bearer ${env.githubToken}` } : { ...BASE };
}
