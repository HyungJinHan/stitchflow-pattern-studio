import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { isShopHost, SHOP, SITE_URL } from '@/lib/site';

/**
 * 뜨개노트(stitch.monique.co.kr): 검색에는 소개(/)만. 다른 화면은 막지 않고 각 화면의 noindex 로 뺀다
 * (robots.txt 로 막으면 로봇이 noindex 를 못 읽어 주소만 올라갈 수 있다). API 만 들르지 않게.
 * 공방 사이트(monique.co.kr): 같은 앱이 주소로 나눠 보이므로, 들어온 주소를 보고 공방 사이트맵을 알려 준다.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  if (isShopHost((await headers()).get('host'))) {
    // 공방 작품 사진(/api/shop/…)은 검색 · 링크 미리 보기 그림으로 쓰이게 열어 둔다
    return { rules: { userAgent: '*', allow: ['/', '/api/shop/'], disallow: '/api/' }, sitemap: `${SHOP.url}/sitemap.xml` };
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
