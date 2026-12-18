import styles from './BrandMark.module.css';

const R = 14.5;
const CROSS = 3.4;
const RING = 5.5;

/** 둘레의 짧은뜨기 5코 — 12시(기둥 사슬) 바로 왼쪽부터 반시계 방향, ×는 세워 둔다 */
const STITCHES = Array.from({ length: 5 }, (_, i) => {
  const a = ((-90 - (360 * (i + 1)) / 6) * Math.PI) / 180;
  return [Math.cos(a) * R, Math.sin(a) * R] as const;
});

/**
 * 뜨개노트 아이콘 — 로딩 표시(매직링 둘레에 짧은뜨기를 뜨는 그림)를 줄여 판 위에 올린 것.
 * 판은 화면과 반대색(밝은 화면은 짙은 판, 어두운 화면은 밝은 판)이라 어느 바탕에서도 한 덩어리로 보인다.
 * 크기는 글자 크기를 따른다(1em) — size 로 바꿀 수 있다.
 */
export function BrandMark({ size = '1em', className }: { size?: number | string; className?: string }) {
  return (
    <svg viewBox="-24 -24 48 48" width={size} height={size} className={`${styles.mark} ${className ?? ''}`} aria-hidden focusable="false">
      <rect x={-24} y={-24} width={48} height={48} rx={11} className={styles.tile} />
      <circle r={RING} className={styles.ring} strokeDasharray={`${(RING * 0.62).toFixed(2)} ${(RING * 0.42).toFixed(2)}`} />
      <ellipse cx={0} cy={-R} rx={2.6} ry={4} className={styles.chain} />
      {STITCHES.map(([x, y], i) => (
        <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} className={styles.stitch}>
          <line x1={-CROSS} y1={-CROSS} x2={CROSS} y2={CROSS} />
          <line x1={CROSS} y1={-CROSS} x2={-CROSS} y2={CROSS} />
        </g>
      ))}
    </svg>
  );
}
