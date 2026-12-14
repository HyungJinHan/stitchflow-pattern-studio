import 'server-only';
import { createUserStore, type User, type UserStore } from '@/lib/auth/users';
import { env } from './env';
import { AuthError, handle } from './http';
import { authDisabled, readCookie, SESSION_COOKIE, SESSION_MAX_AGE, sessionSecret, signSession, verifySession } from './session';

let store: UserStore | null = null;

export function getUserStore(): UserStore {
  if (!store) store = createUserStore({ supabaseUrl: env.supabaseUrl, supabaseServiceKey: env.supabaseServiceKey });
  return store;
}

/** 로그인 5번 실패하면 15분 잠금 */
export const LOCK_AFTER = 5;
export const LOCK_MS = 15 * 60 * 1000;

/**
 * 요청의 세션 쿠키를 서명 + DB 로 확인한다.
 * 비밀번호를 바꾼 뒤의 옛 쿠키(버전 불일치)는 거부한다.
 * allowMustChange=false 면 비밀번호 변경 전 상태도 거부(403).
 */
export async function requireUser(req: Request, opts: { allowMustChange?: boolean } = {}): Promise<User | null> {
  if (authDisabled()) return null;
  const secret = sessionSecret();
  if (!secret) throw new AuthError(401, '서버에 SESSION_SECRET 이 설정되지 않았습니다.');
  const claims = await verifySession(secret, readCookie(req.headers.get('cookie'), SESSION_COOKIE));
  if (!claims) throw new AuthError(401, '로그인이 필요합니다.');
  const user = await getUserStore().findById(claims.uid);
  if (!user || user.passwordChangedAt !== claims.pwv) throw new AuthError(401, '다시 로그인해 주세요.');
  if (user.mustChangePassword && !opts.allowMustChange) throw new AuthError(403, '비밀번호를 먼저 변경해 주세요.');
  return user;
}

/** 로그인이 필요한 API route handler */
export function authed<C>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return handle(async (req: Request, ctx: C) => {
    await requireUser(req);
    return fn(req, ctx);
  });
}

export async function sessionCookie(user: User) {
  const secret = sessionSecret();
  if (!secret) throw new AuthError(401, '서버에 SESSION_SECRET 이 설정되지 않았습니다.');
  return {
    name: SESSION_COOKIE,
    value: await signSession(secret, { uid: user.id, pwv: user.passwordChangedAt, mustChange: user.mustChangePassword }),
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: SESSION_MAX_AGE,
    },
  };
}
