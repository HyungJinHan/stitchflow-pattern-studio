import { ShopLoader } from './ShopDeco';
import styles from './shop.module.css';

/** 공방 화면을 여는 동안 — 뜨개노트 로딩 표시 대신 공방 첫 화면 꾸밈과 같은 그림 */
export default function Loading() {
  return (
    <div className={styles.page}>
      <div className={styles.loading} role="status" aria-live="polite">
        <ShopLoader />
        <span>불러오는 중…</span>
      </div>
    </div>
  );
}
