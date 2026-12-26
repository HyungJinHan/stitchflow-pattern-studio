import { NextResponse, type NextRequest } from 'next/server';
import { apiTranslator } from '@/i18n/api';
import { LOCALE_COOKIE } from '@/i18n/config';
import { getRepository } from '@/lib/server/repository';
import { workKey, workPath } from '@/lib/showcase';
import { isAppHost, isShopHost, SHOP, SITE_URL } from '@/lib/site';
import { authDisabled, SESSION_COOKIE, sessionSecret, verifySession } from '@/lib/server/session';

/**
 * 접근 제어 (Next.js 16 proxy, 구 middleware)
 *  - 로그인 안 됨: / 는 소개(랜딩), /about · /login 은 그대로, 나머지는 /login
 *  - 로그인함: / 는 작품 목록, /about 은 소개(버튼만 «뜨개노트로 이동»), /login 은 작품 목록으로
 *  - 비밀번호 변경이 필요한 계정 → /account/password 만 열어 준다
 * 여기서는 쿠키 서명만 본다(빠름). 비밀번호 버전 대조(DB)는 API 의 requireUser 가 한다.
 * 로컬 개발에서 AUTH_DISABLED=true 면 통과 (운영에서는 무시).
 */
const PUBLIC = ['/api/auth/login', '/api/auth/logout', '/api/health', '/shop', '/api/shop', '/v'];
/** 로그인 전에만 쓰는 화면 (로그인하면 작품 목록으로) */
const GUEST = ['/login'];
const CHANGE_PASSWORD = ['/account/password', '/api/auth/password', '/api/auth/me'];

const match = (list: string[], p: string) => list.some((x) => p === x || p.startsWith(`${x}/`));


export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // 공방 사이트: 첫 주소는 공방 화면, 사진만 함께 열고 나머지 주소는 뜨개노트(stitch.monique.co.kr)로 보낸다
  if (isShopHost(req.headers.get('host'))) {
    // www ↔ 맨 주소 넘기기는 Vercel 도메인 설정에 맡긴다 (여기서도 넘기면 Vercel 의 반대 방향 넘기기와 끝없이 돈다)
    if (pathname === '/') {
      const url = req.nextUrl.clone();
      url.pathname = '/shop';
      return NextResponse.rewrite(url);
    }
    // 작품 모음 (카테고리로 골라 보기)
    if (pathname === '/works') {
      const url = req.nextUrl.clone();
      url.pathname = '/shop/works';
      return NextResponse.rewrite(url);
    }
    // 작품 한 장 (/works/번호/이름) — 주소는 그대로 두고 공방 화면 안의 작품 화면을 보인다.
    // 화면은 먼저 흘려 보내기 시작해서(로딩 화면) 그 안에서는 상태 코드를 못 바꾸므로, 없는 작품(404) ·
    // 이름이 바뀐 주소(308)는 여기서 먼저 가린다 — 검색엔진이 옛 주소를 새 주소로 옮겨 기억하게.
    if (match(['/works'], pathname)) {
      const url = req.nextUrl.clone();
      const work = (await getRepository().listShowcase()).find((w) => workKey(w.id) === pathname.split('/')[2]);
      if (!work) {
        url.pathname = '/shop/works-not-found';
        return NextResponse.rewrite(url);
      }
      if (decodeURIComponent(pathname) !== workPath(work)) return NextResponse.redirect(new URL(encodeURI(workPath(work)), SHOP.url), 308);
      url.pathname = `/shop${pathname}`;
      return NextResponse.rewrite(url);
    }
    // 공방 관리 — 로그인 화면까지 공방 주소에서 보인다 (로그인했는지는 화면 · API 가 본다)
    if (pathname === '/admin') {
      const url = req.nextUrl.clone();
      url.pathname = '/shop/admin';
      return NextResponse.rewrite(url);
    }
    if (match(['/shop/admin'], pathname)) return NextResponse.redirect(new URL('/admin', SHOP.url));
    if (match(['/shop', '/api/shop'], pathname)) return NextResponse.next();
    return NextResponse.redirect(new URL(pathname + req.nextUrl.search, SITE_URL));
  }
  // 공방 관리는 공방 주소에서만 — 뜨개노트 주소로 들어오면 넘긴다 (로컬 · 미리 보기 주소에서는 /shop/admin 을 그대로 연다)
  if (match(['/admin', '/shop/admin'], pathname) && isAppHost(req.headers.get('host'))) return NextResponse.redirect(new URL('/admin', SHOP.url));
  if (authDisabled()) return NextResponse.next();
  if (match(PUBLIC, pathname)) return NextResponse.next();

  const secret = sessionSecret();
  const claims = secret ? await verifySession(secret, req.cookies.get(SESSION_COOKIE)?.value) : null;
  const isApi = pathname.startsWith('/api/');
  const to = (path: string) => {
    const url = req.nextUrl.clone();
    url.pathname = path;
    url.search = '';
    return url;
  };

  if (!claims) {
    // 처음 온 분에게는 첫 주소에서 바로 소개를 보인다 (주소는 / 그대로)
    if (pathname === '/') return NextResponse.rewrite(to('/about'));
    if (pathname === '/about' || match(GUEST, pathname)) return NextResponse.next();
    if (isApi) return NextResponse.json({ error: apiTranslator(req.cookies.get(LOCALE_COOKIE)?.value)('loginRequired') }, { status: 401 });
    const url = to('/login');
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  if (claims.mustChange && !match(CHANGE_PASSWORD, pathname)) {
    if (isApi) return NextResponse.json({ error: apiTranslator(req.cookies.get(LOCALE_COOKIE)?.value)('changePasswordFirst') }, { status: 403 });
    return NextResponse.redirect(to('/account/password'));
  }
  if (match(GUEST, pathname)) return NextResponse.redirect(to('/'));
  return NextResponse.next();
}

export const config = {
  // brand/ (워터마크 · 모닉 아이콘) 은 공개 저장소에도 있는 그림이라 로그인 전 화면(카피라이트)에서도 보이게 둔다
  // landing/ 은 소개 화면의 작업 화면 그림 (예시 도안이라 공개해도 된다)
  // robots.txt · sitemap.xml 은 검색 로봇이 로그인 없이 읽어야 한다
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|robots.txt|sitemap.xml|brand/|landing/).*)'],
};
