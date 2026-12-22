import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { isShopHost, SHOP, SITE_URL } from '@/lib/site';

/** 검색에 올릴 주소 — 뜨개노트는 소개 화면(/) 하나, 공방 사이트는 첫 화면 하나 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isShopHost((await headers()).get('host'))) {
    return [{ url: `${SHOP.url}/`, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 }];
  }
  return [{ url: `${SITE_URL}/`, changeFrequency: 'monthly', priority: 1 }];
}
