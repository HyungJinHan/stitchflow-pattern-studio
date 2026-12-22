import { shopPhotoUrl, workPath, type ShowcaseItem } from '@/lib/showcase';
import { ShopPhoto } from './ShopPhoto';
import styles from './shop.module.css';

const TONES = ['t1', 't3', 't2', 't4', 't5', 't6'];

/**
 * 작품 모음 — 사진을 누르면 그 작품 한 장 화면(/works/번호/이름)으로 간다.
 * base: 뜨개노트 주소에서 볼 때는 '/shop' (monique.co.kr 은 '').
 * 작품마다 주소가 있어야 검색엔진이 작품 하나하나를 찾아 보여 줄 수 있다 (예전 크게 보기 창 대신).
 */
export function ShopWorks({ works, base = '' }: { works: ShowcaseItem[]; base?: '' | '/shop' }) {
  return (
    <div className={styles.grid}>
      {works.map((w, i) => (
        <a key={w.id} id={`work-${w.id}`} href={base + workPath(w)} className={styles.card}>
          <div className={`${styles.ph} ${styles[TONES[i % TONES.length]]}`}>
            <ShopPhoto className={styles.photo} src={shopPhotoUrl(w)} alt={w.title} lazy />
          </div>
          <b>{w.title}</b>
          {w.intro && <span>{w.intro}</span>}
        </a>
      ))}
    </div>
  );
}
