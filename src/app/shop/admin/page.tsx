import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getRepository } from '@/lib/server/repository';
import { shopAdminState } from '@/lib/server/shopAdmin';
import { SHOP } from '@/lib/site';
import { AdminApp } from './AdminApp';
import styles from './admin.module.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: `공방 관리 · ${SHOP.name}`, robots: { index: false, follow: false } };

/** 공방 관리 — monique.co.kr/admin 으로 들어오면 뜨개노트 주소의 이 화면으로 온다 (뜨개노트 로그인을 같이 쓰므로) */
export default async function ShopAdminPage() {
  const state = await shopAdminState();
  if (state === 'login') redirect('/login?next=/shop/admin');
  if (state === 'denied') {
    return (
      <div className={`${styles.page} ${styles.denied}`}>
        <h1>관리자 계정만 들어올 수 있어요</h1>
        <p>공방 관리자로 지정한 뜨개노트 계정으로 다시 로그인해 주세요.</p>
        <a className={styles.ghost} href="/">
          뜨개노트로 가기
        </a>
      </div>
    );
  }
  const repo = getRepository();
  const [site, works] = await Promise.all([repo.getShopSite(), repo.listShopWorks()]);
  return <AdminApp initial={{ site, works }} />;
}
