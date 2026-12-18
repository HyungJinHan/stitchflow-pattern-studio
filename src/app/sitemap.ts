import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/** 검색에 올릴 주소는 소개 화면(/) 하나 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, changeFrequency: 'monthly', priority: 1 }];
}
