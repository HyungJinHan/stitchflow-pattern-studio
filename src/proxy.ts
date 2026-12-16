import { NextResponse, type NextRequest } from 'next/server';
import { apiTranslator } from '@/i18n/api';
import { LOCALE_COOKIE } from '@/i18n/config';
import { authDisabled, SESSION_COOKIE, sessionSecret, verifySession } from '@/lib/server/session';

/**
 * 접근 제어 (Next.js 16 proxy, 구 middleware)
 *  - 로그인 안 됨 → /login
 *  - 비밀번호 변경이 필요한 계정 → /account/password 만 열어 준다
 * 여기서는 쿠키 서명만 본다(빠름). 비밀번호 버전 대조(DB)는 API 의 requireUser 가 한다.
 * 로컬 개발에서 AUTH_DISABLED=true 면 통과 (운영에서는 무시).
 */
const PUBLIC = ['/login', '/api/auth/login', '/api/auth/logout', '/api/health'];
const CHANGE_PASSWORD = ['/account/password', '/api/auth/password', '/api/auth/me'];

const match = (list: string[], p: string) => list.some((x) => p === x || p.startsWith(`${x}/`));

export async function proxy(req: NextRequest) {
  if (authDisabled()) return NextResponse.next();
  const { pathname } = req.nextUrl;
  if (match(PUBLIC, pathname)) return NextResponse.next();

  const secret = sessionSecret();
  const claims = secret ? await verifySession(secret, req.cookies.get(SESSION_COOKIE)?.value) : null;
  const isApi = pathname.startsWith('/api/');

  if (!claims) {
    if (isApi) return NextResponse.json({ error: apiTranslator(req.cookies.get(LOCALE_COOKIE)?.value)('loginRequired') }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = pathname === '/' ? '' : `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  if (claims.mustChange && !match(CHANGE_PASSWORD, pathname)) {
    if (isApi) return NextResponse.json({ error: apiTranslator(req.cookies.get(LOCALE_COOKIE)?.value)('changePasswordFirst') }, { status: 403 });
    const url = req.nextUrl.clone();
    url.pathname = '/account/password';
    url.search = '';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // brand/ (워터마크 · 모닉 아이콘) 은 공개 저장소에도 있는 그림이라 로그인 전 화면(카피라이트)에서도 보이게 둔다
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|brand/).*)'],
};
