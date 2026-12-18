import type { PointerEvent, ReactNode } from 'react';
import styles from './FoldHead.module.css';

interface Props {
  open: boolean;
  onToggle: () => void;
  title: ReactNode;
  /** 제목 옆 회색 숫자 */
  count?: number;
  /** 펼친 내용의 id */
  controls?: string;
  /** 접혔을 때만 제목 뒤에 보일 미리보기 */
  peek?: ReactNode;
  onPointerDown?: (e: PointerEvent) => void;
  className?: string;
}

/**
 * 눌러서 펼치고 접는 머리 줄 — ▸ 가 돌아가고, 제목 · 개수 · (접혔을 때) 미리보기 (12-18 형진님 목업 7).
 * 기호 팔레트 분류와 시작 카드 묶음이 같이 쓴다.
 */
export function FoldHead({ open, onToggle, title, count, controls, peek, onPointerDown, className }: Props) {
  return (
    <button type="button" className={`${styles.head} ${className ?? ''}`} aria-expanded={open} aria-controls={controls} onPointerDown={onPointerDown} onClick={onToggle}>
      <span className={styles.caret} aria-hidden>
        ▸
      </span>
      <b className={styles.title}>{title}</b>
      {count != null && <span className={styles.count}>{count}</span>}
      {!open && peek && <span className={styles.peek}>{peek}</span>}
    </button>
  );
}
