import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/**
 * 검색에는 소개(/)만. 다른 화면은 막지 않고 각 화면의 noindex 로 뺀다
 * (robots.txt 로 막으면 로봇이 noindex 를 못 읽어 주소만 올라갈 수 있다). API 만 들르지 않게.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
