import 'server-only';
import { headers } from 'next/headers';
import { getUserStore, requireUser } from './auth';
import { AuthError, handle } from './http';
import { authDisabled, readCookie, SESSION_COOKIE, sessionSecret, verifySession } from './session';

/**
 * 공방 관리자 — 서버 전용 환경변수 SHOP_ADMIN_USERS 에 적은 뜨개노트 아이디만 (쉼표로 여러 개).
 * 비어 있으면 아무도 관리 페이지를 못 쓴다. 로컬 개발(AUTH_DISABLED)에서는 누구나.
 */
export function shopAdmins(): string[] {
  return (process.env.SHOP_ADMIN_USERS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

const isAdmin = (username: string) => shopAdmins().includes(username.toLowerCase());

/** 공방 관리 API — 로그인 + 관리자 아이디 */
export async function requireShopAdmin(req: Request): Promise<void> {
  if (authDisabled()) return;
  const user = await requireUser(req);
  if (!user || !isAdmin(user.username)) throw new AuthError(403, 'shopAdminOnly');
}

export function shopAdminOnly<C>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return handle(async (req: Request, ctx: C) => {
    await requireShopAdmin(req);
    return fn(req, ctx);
  });
}

/** 관리 화면용 — 로그인 안 됨 · 관리자 아님 · 관리자 */
export async function shopAdminState(): Promise<'login' | 'denied' | 'ok'> {
  if (authDisabled()) return 'ok';
  const secret = sessionSecret();
  if (!secret) return 'login';
  const claims = await verifySession(secret, readCookie((await headers()).get('cookie'), SESSION_COOKIE));
  if (!claims) return 'login';
  const user = await getUserStore().findById(claims.uid);
  if (!user || user.passwordChangedAt !== claims.pwv) return 'login';
  if (user.mustChangePassword) return 'login';
  return isAdmin(user.username) ? 'ok' : 'denied';
}
