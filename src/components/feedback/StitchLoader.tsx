import styles from './StitchLoader.module.css';
import { useTranslations } from 'next-intl';

interface Props {
  /** 지름(px) */
  size?: number;
  /** 아래에 보일 말 (없으면 기호만) */
  label?: string;
  /** 다른 요소 안에 작게 넣을 때 (가운데 정렬 · 여백 없음) */
  inline?: boolean;
  /** 꾸밈으로만 쓸 때 (로그인 화면 맨 위) — 코를 강조색으로, 읽기 프로그램에는 알리지 않는다 */
  mark?: boolean;
}

const STITCHES = 8;
const R = 30;

/**
 * 뜨개노트 로딩 표시 — 매직링 둘레에 짧은뜨기(×)가 한 코씩 떠지고, 한 바퀴를 다 뜨면 처음부터 다시 뜬다.
 * 12시에는 기둥 사슬(○), 진행 방향은 도안과 같은 반시계 방향.
 */
export function StitchLoader({ size = 96, label, inline, mark }: Props) {
  const tc = useTranslations('common');
  return (
    <div className={`${styles.wrap} ${inline ? styles.inline : ''} ${mark ? styles.mark : ''}`} {...(mark ? { 'aria-hidden': true } : { role: 'status', 'aria-live': 'polite' })}>
      <svg width={size} height={size} viewBox="-48 -48 96 96" className={styles.svg} aria-hidden>
        <circle r={R} className={styles.guide} />
        <circle r={11} className={styles.ring} />
        <ellipse cx={0} cy={-R} rx={3.4} ry={5.4} className={styles.chain} />
        {Array.from({ length: STITCHES }, (_, i) => {
          // 12시 바로 왼쪽부터 반시계 방향으로
          const deg = -90 - (360 * (i + 1)) / (STITCHES + 1);
          const a = (deg * Math.PI) / 180;
          const x = Math.cos(a) * R;
          const y = Math.sin(a) * R;
          return (
            <g
              key={i}
              transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(deg + 90).toFixed(1)})`}
              className={styles.stitch}
              style={{ animationDelay: `${(i * 0.16).toFixed(2)}s` }}
            >
              <line x1={-5} y1={-5} x2={5} y2={5} />
              <line x1={5} y1={-5} x2={-5} y2={5} />
            </g>
          );
        })}
      </svg>
      {mark ? null : label ? <span className={styles.label}>{label}</span> : <span className="sr-only">{tc('loading')}</span>}
    </div>
  );
}
