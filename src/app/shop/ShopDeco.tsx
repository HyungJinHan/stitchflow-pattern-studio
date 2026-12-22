import styles from './shop.module.css';

/** 실타래 그림 (첫 화면 · 로딩 표시가 같이 쓴다) */
function Ball({ className }: { className?: string }) {
  return (
    <g className={className}>
      <circle cx="50" cy="50" r="44" className={styles.yBody} />
      <g className={styles.yLine}>
        <path d="M14 38 C 34 22, 66 22, 86 40" />
        <path d="M10 52 C 34 34, 70 34, 92 54" />
        <path d="M14 66 C 38 48, 70 50, 88 70" />
        <path d="M30 14 C 22 40, 26 70, 42 92" />
        <path d="M46 8 C 38 36, 42 68, 58 94" />
      </g>
    </g>
  );
}

/** 첫 화면 꾸밈 — 사진 묶음 왼쪽 아래로 실타래가 굴러 들어오고, 실 한 가닥이 풀려 나간다 */
export function HeroDeco() {
  return (
    <>
      <svg className={styles.thread} viewBox="0 0 620 120" aria-hidden>
        <path d="M610 40 C 540 110, 470 10, 400 70 S 260 120, 200 60 S 80 20, 10 95" />
      </svg>
      <svg className={styles.yarn} viewBox="0 0 100 100" aria-hidden>
        <Ball />
      </svg>
    </>
  );
}

/** 로딩 표시 — 실타래가 돌면서 실이 감겨 들어간다 */
export function ShopLoader() {
  return (
    <svg className={styles.loadYarn} viewBox="0 0 100 100" aria-hidden>
      <path className={styles.loadWind} d="M-40 88 C -10 70, 20 96, 46 88" />
      <Ball className={styles.loadBall} />
    </svg>
  );
}
