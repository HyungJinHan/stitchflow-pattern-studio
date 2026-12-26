import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { getRepository } from '@/lib/server/repository';
import { workPath } from '@/lib/showcase';
import { isShopHost, SHOP, SITE_URL } from '@/lib/site';

/** 검색에 올릴 주소 — 뜨개노트는 소개 화면(/) 하나, 공방 사이트는 첫 화면 · 작품 모음 · 공방에 올린 작품마다 한 장 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isShopHost((await headers()).get('host'))) {
    const works = await getRepository().listShowcase();
    return [
      { url: `${SHOP.url}/`, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
      ...(works.length ? [{ url: `${SHOP.url}/works`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.8 }] : []),
      ...works.map((w) => ({ url: `${SHOP.url}${encodeURI(workPath(w))}`, lastModified: new Date(w.updatedAt), changeFrequency: 'monthly' as const, priority: 0.7 })),
    ];
  }
  return [{ url: `${SITE_URL}/`, changeFrequency: 'monthly', priority: 1 }];
}
