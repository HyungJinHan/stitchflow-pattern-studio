import 'server-only';
import { DUMMY_HASH, verifyPassword } from '@/lib/auth/password';
import { createUserStore, type User, type UserStore } from '@/lib/auth/users';
import { env } from './env';
import { apiError, AuthError, handle } from './http';
import { authDisabled, readCookie, SESSION_COOKIE, SESSION_MAX_AGE, sessionSecret, SHOP_ADMIN_COOKIE, signSession, verifySession, type SessionKind } from './session';

let store: UserStore | null = null;

export function getUserStore(): UserStore {
  if (!store) store = createUserStore({ supabaseUrl: env.supabaseUrl, supabaseServiceKey: env.supabaseServiceKey });
  return store;
}

/** 로그인 5번 실패하면 15분 잠금 */
export const LOCK_AFTER = 5;
export const LOCK_MS = 15 * 60 * 1000;

/** 아이디 · 비밀번호 확인 (뜨개노트 · 공방 관리 로그인이 같이 쓴다). 틀리거나 잠겼으면 오류 응답을 돌려준다 */
export async function checkPassword(username: string, password: string): Promise<User | Response> {
  const users = getUserStore();
  const user = await users.findByUsername(username);

  // 비밀번호를 맞춰 보기 전에 시도 횟수부터 올린다 — 나중에 올리면 한꺼번에 몰린 시도가 모두 «아직 안 잠김» 으로 통과한다
  const lockedUntil = user && (await users.claimAttempt(user.id, LOCK_AFTER, LOCK_MS));

  // 아이디가 없어도 같은 시간이 걸리게 (아이디 존재 여부를 흘리지 않는다)
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

  if (lockedUntil) return apiError(429, 'locked', { min: Math.max(1, Math.ceil((lockedUntil - Date.now()) / 60000)) });
  if (!user || !ok) {
    await new Promise((r) => setTimeout(r, 400));
    return apiError(401, 'loginFail');
  }
  await users.clearFailures(user.id);
  return user;
}

/**
 * 요청의 세션 쿠키를 서명 + DB 로 확인한다.
 * 비밀번호를 바꾼 뒤의 옛 쿠키(버전 불일치)는 거부한다.
 * allowMustChange=false 면 비밀번호 변경 전 상태도 거부(403).
 */
export async function requireUser(req: Request, opts: { allowMustChange?: boolean } = {}): Promise<User | null> {
  if (authDisabled()) return null;
  const secret = sessionSecret();
  if (!secret) throw new AuthError(401, 'noSecret');
  const claims = await verifySession(secret, readCookie(req.headers.get('cookie'), SESSION_COOKIE));
  if (!claims) throw new AuthError(401, 'loginRequired');
  const user = await getUserStore().findById(claims.uid);
  if (!user || user.passwordChangedAt !== claims.pwv) throw new AuthError(401, 'relogin');
  if (user.mustChangePassword && !opts.allowMustChange) throw new AuthError(403, 'changePasswordFirst');
  return user;
}

/** 로그인이 필요한 API route handler */
export function authed<C>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return handle(async (req: Request, ctx: C) => {
    await requireUser(req);
    return fn(req, ctx);
  });
}

export async function sessionCookie(user: User, kind: SessionKind = 'v2') {
  const secret = sessionSecret();
  if (!secret) throw new AuthError(401, 'noSecret');
  return {
    name: kind === 'v2' ? SESSION_COOKIE : SHOP_ADMIN_COOKIE,
    value: await signSession(secret, { uid: user.id, pwv: user.passwordChangedAt, mustChange: user.mustChangePassword }, kind),
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: SESSION_MAX_AGE,
    },
  };
}
