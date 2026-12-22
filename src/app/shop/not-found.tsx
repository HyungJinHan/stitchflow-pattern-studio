import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { SHOP } from '@/lib/site';
import { shopHome, type ShopHome } from './ShopChrome';
import { ShopOops } from './ShopOops';
import styles from './shop.module.css';

export const metadata: Metadata = { title: `찾는 작품이 없어요 · ${SHOP.name}`, robots: { index: false } };

/** 공방 사이트 404 — 없는 작품 주소 (뜨개노트 404 화면 대신) */
export function ShopNotFoundScreen({ home }: { home: ShopHome }) {
  return (
    <ShopOops home={home} art="lost" eyebrow="404" title="찾으시는 작품이 없어요" text="주소가 바뀌었거나 내려 둔 작품일 수 있어요. 다른 작품을 보러 가 볼까요?">
      <a className={`${styles.btn} ${styles.fill}`} href={`${home}#works`}>
        작품 모음으로
      </a>
      <a className={`${styles.btn} ${styles.line}`} href={home}>
        첫 화면으로
      </a>
    </ShopOops>
  );
}

/** 작품 화면에서 없는 작품일 때 — 들어온 주소에 맞춰 공방 첫 화면으로 */
export default async function ShopNotFound() {
  return <ShopNotFoundScreen home={shopHome((await headers()).get('host'))} />;
}
