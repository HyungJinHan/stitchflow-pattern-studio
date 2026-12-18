import { StitchGlyph } from '@/components/chart/StitchGlyph';
import type { StitchId } from '@/lib/crochet/types';
import styles from './FloatingStitches.module.css';

/** [기호, 가로 %, 세로 %] */
export type FloatItem = [StitchId, number, number];

/**
 * 배경에 흐리게 떠다니는 코바늘 기호 (로그인 화면 · 소개 첫 화면).
 * 부모를 가득 채우고(fixed 면 화면 전체), 누를 수 없으며, 움직임 줄이기 설정이면 멈춘다.
 */
export function FloatingStitches({ items, fixed, className }: { items: FloatItem[]; fixed?: boolean; className?: string }) {
  return (
    <div className={`${styles.float} ${fixed ? styles.fixed : ''} ${className ?? ''}`} aria-hidden>
      {items.map(([sym, x, y], i) => (
        <svg key={i} viewBox="-14 -14 28 28" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(-i * 0.9).toFixed(1)}s` }}>
          <StitchGlyph sym={sym} h={sym === 'hdc' || sym === 'dc' ? 20 : 14} spread={14} />
        </svg>
      ))}
    </div>
  );
}
