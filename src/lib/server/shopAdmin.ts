import 'server-only';
import { headers } from 'next/headers';
import type { User } from '@/lib/auth/users';
import { getUserStore } from './auth';
import { AuthError, handle } from './http';
import { authDisabled, readCookie, sessionSecret, SHOP_ADMIN_COOKIE, verifySession } from './session';

/**
 * 공방 관리자 — 서버 전용 환경변수 SHOP_ADMIN_USERS 에 적은 뜨개노트 아이디만 (쉼표로 여러 개).
 * 계정은 뜨개노트와 같지만 로그인은 따로다 — 공방 주소의 전용 쿠키(monic_admin)만 본다.
 * 비어 있으면 아무도 관리 페이지를 못 쓴다. 로컬 개발(AUTH_DISABLED)에서는 누구나.
 */
export function shopAdmins(): string[] {
  return (process.env.SHOP_ADMIN_USERS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export const isShopAdmin = (user: User) => shopAdmins().includes(user.username.toLowerCase());

/** 공방 관리에 로그인했는가 — 서명 · 비밀번호 버전 · 관리자 아이디를 모두 본다 */
async function signedIn(cookie: string | null): Promise<boolean> {
  if (authDisabled()) return true;
  const secret = sessionSecret();
  const claims = secret && (await verifySession(secret, readCookie(cookie, SHOP_ADMIN_COOKIE), 'shop1'));
  if (!claims) return false;
  const user = await getUserStore().findById(claims.uid);
  return !!user && user.passwordChangedAt === claims.pwv && !user.mustChangePassword && isShopAdmin(user);
}

/** 관리 화면용 */
export const shopAdminSignedIn = async () => signedIn((await headers()).get('cookie'));

/** 공방 관리 API */
export function shopAdminOnly<C>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return handle(async (req: Request, ctx: C) => {
    if (!(await signedIn(req.headers.get('cookie')))) throw new AuthError(401, 'loginRequired');
    return fn(req, ctx);
  });
}
