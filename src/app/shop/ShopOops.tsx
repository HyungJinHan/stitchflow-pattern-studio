import { ShopFooter, ShopNav, type ShopHome } from './ShopChrome';
import { OopsArt } from './ShopDeco';
import styles from './shop.module.css';

/** 공방 사이트의 없는 주소 · 오류 화면 — 위 메뉴 · 바닥글 · 낮 밤 색은 첫 화면과 같고, 가운데에 그림과 안내만 둔다 */
export function ShopOops({ home, art, eyebrow, title, text, children }: { home: ShopHome; art: 'lost' | 'tangled'; eyebrow: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <ShopNav home={home} />
      <main className={styles.oops}>
        <OopsArt kind={art} />
        <p className={styles.kicker}>{eyebrow}</p>
        <h1>{title}</h1>
        <p className={styles.oopsText}>{text}</p>
        <div className={styles.oopsBtns}>{children}</div>
      </main>
      <ShopFooter />
    </div>
  );
}
