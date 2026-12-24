import type { Metadata } from 'next';
import { getRepository } from '@/lib/server/repository';
import { shopAdminSignedIn } from '@/lib/server/shopAdmin';
import { SHOP } from '@/lib/site';
import { AdminApp } from './AdminApp';
import { AdminLogin } from './AdminLogin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: `공방 관리 · ${SHOP.name}`, robots: { index: false, follow: false } };

/** 공방 관리 (monique.co.kr/admin) — 로그인하지 않았으면 같은 주소에서 공방 모양 로그인을 보인다 */
export default async function ShopAdminPage() {
  if (!(await shopAdminSignedIn())) return <AdminLogin />;
  const repo = getRepository();
  const [site, works] = await Promise.all([repo.getShopSite(), repo.listShopWorks()]);
  return <AdminApp initial={{ site, works }} />;
}
