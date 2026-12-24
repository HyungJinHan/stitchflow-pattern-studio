import 'server-only';
import { sortByOrder, type ShopSite } from '@/lib/shopSite';
import type { ShowcaseItem } from '@/lib/showcase';
import { getRepository } from './repository';

/** 공방 사이트 설정과, 관리 페이지에서 정한 순서로 놓은 공개 작품 */
export async function shopSiteAndWorks(): Promise<{ site: ShopSite; works: ShowcaseItem[] }> {
  const repo = getRepository();
  const [site, works] = await Promise.all([repo.getShopSite(), repo.listShowcase()]);
  return { site, works: sortByOrder(works, site.workOrder) };
}
