import type { ReactNode } from 'react';
import styles from './Segmented.module.css';

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  /** 마우스를 올리면 보일 말풍선 */
  tip?: string;
}

interface Props<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** 화면 낭독기가 읽는 묶음 이름 */
  label: string;
  /** 한 줄을 꽉 채운다 (없으면 내용만큼) */
  fill?: boolean;
  className?: string;
}

/**
 * 둘 이상 중 하나를 고르는 버튼 묶음 — 회색 틀 안에서 고른 칸만 흰 바탕으로 떠오른다 (12-18 형진님 목업 7).
 * 이미 고른 칸을 다시 눌러도 onChange 는 부르지 않는다.
 */
export function Segmented<T extends string>({ options, value, onChange, label, fill, className }: Props<T>) {
  return (
    <div className={`${styles.seg} ${fill ? styles.fill : ''} ${className ?? ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} data-tip={o.tip} onClick={() => o.value !== value && onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
