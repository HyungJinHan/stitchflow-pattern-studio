import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getTranslations } from 'next-intl/server';
import { Landing } from '@/components/landing/Landing';
import { authDisabled, SESSION_COOKIE, sessionSecret, verifySession } from '@/lib/server/session';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  const title = t('about');
  const description = t('aboutDescription');
  const image = { url: '/landing/og.png', width: 1200, height: 630, alt: t('aboutImageAlt') };
  // /about 과 로그인 전 / 는 같은 화면 — 검색에는 / 하나로 올린다
  return {
    title,
    description,
    robots: { index: true, follow: false },
    alternates: { canonical: '/' },
    openGraph: { type: 'website', url: '/', siteName: t('siteName'), locale: 'ko_KR', title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

/** 로그인한 상태인가 (쿠키 서명만 본다 — 버튼을 고르는 데만 쓴다) */
async function loggedIn(): Promise<boolean> {
  if (authDisabled()) return true;
  const secret = sessionSecret();
  if (!secret) return false;
  return !!(await verifySession(secret, (await cookies()).get(SESSION_COOKIE)?.value));
}

/** 소개(랜딩): 로그인 전에는 / 도 이 화면 (proxy 가 바꿔 보여 준다) */
export default async function AboutPage() {
  return <Landing loggedIn={await loggedIn()} />;
}
