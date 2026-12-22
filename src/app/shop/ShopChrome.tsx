import { isShopHost, SHOP } from '@/lib/site';
import { ShopMode } from './ShopMode';
import styles from './shop.module.css';

/** 공방 첫 화면 주소 — monique.co.kr 에서는 '/', 뜨개노트 주소(stitch.monique.co.kr · 로컬)에서는 '/' 가 뜨개노트라 '/shop' */
export type ShopHome = '/' | '/shop';
export const shopHome = (host: string | null | undefined): ShopHome => (isShopHost(host) ? '/' : '/shop');

/**
 * 공방 사이트 위 메뉴 · 바닥글 — 첫 화면과 작품 한 장 화면이 같이 쓴다.
 * home: 첫 화면이면 '' (같은 화면 안으로 내려가기), 다른 화면이면 공방 첫 화면 주소 (shopHome).
 */
export function ShopNav({ home = '' }: { home?: '' | ShopHome }) {
  return (
    <nav className={styles.nav}>
      <div className={styles.inner}>
        <a className={styles.logo} href={home || '#top'}>
          <i>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/monic.png" alt="" />
          </i>
          {SHOP.name}
        </a>
        <div className={styles.links}>
          <a href={`${home}#works`}>작품</a>
          <a href={`${home}#class`}>클래스</a>
          <a href={`${home}#story`}>공방 이야기</a>
          <a href={`${home}#visit`}>오시는 길</a>
        </div>
        <ShopMode />
        <a className={`${styles.btn} ${styles.line}`} href={SHOP.instagram} target="_blank" rel="noreferrer">
          인스타그램 ↗
        </a>
      </div>
    </nav>
  );
}

export function ShopFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <span>
          © {year} {SHOP.name}
        </span>
        <a href={SHOP.instagram} target="_blank" rel="noreferrer">
          인스타그램 ↗
        </a>
        <a href={SHOP.instagram} target="_blank" rel="noreferrer">
          문의하기 (인스타그램 메시지)
        </a>
        <span className={`${styles.nightOnly} ${styles.goodnight}`}>오늘 뜨개는 여기까지, 좋은 밤 보내세요</span>
      </div>
    </footer>
  );
}
