import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from '@/lib/server/session';

/**
 * 접근 제어 (Next.js 16 proxy, 구 middleware)
 * APP_PASSWORD 가 설정된 경우에만 동작한다. 로컬 개발에서는 비워두면 잠금 없음.
 * 개인 계정 기능이 붙으면 이 파일에서 세션 검증 방식을 교체한다.
 */
const PUBLIC = ['/login', '/api/auth/login', '/api/health'];

export async function proxy(req: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return NextResponse.next();

  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();

  const secret = process.env.SESSION_SECRET ?? password;
  if (await verifySession(secret, req.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();

  if (pathname.startsWith('/api/')) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.searchParams.set('next', pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'],
};
