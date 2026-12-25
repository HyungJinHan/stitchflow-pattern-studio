'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import styles from './ColorPick.module.css';

/** 고를 수 있는 색 — 기호 만들기와 도식 글자가 같이 쓴다. 이름은 ko.json 의 color */
const SWATCHES = [
  ['#dc2626', 'red'],
  ['#ea580c', 'orange'],
  ['#16a34a', 'green'],
  ['#2563eb', 'blue'],
  ['#9333ea', 'purple'],
  ['#db2777', 'pink'],
  ['#a16207', 'brown'],
] as const;

/** 색 동그라미 줄: 기본 · 일곱 색 · 「직접 고르기」. 기본 색은 undefined */
export function ColorPick({ value, onPick, children }: { value?: string; onPick: (color: string | undefined) => void; children?: ReactNode }) {
  const t = useTranslations('color');
  const own = !!value && !SWATCHES.some(([c]) => c === value);
  return (
    <span className={styles.row} role="group" aria-label={t('label')}>
      <button type="button" className={styles.dot} style={{ background: 'var(--ink)' }} aria-pressed={!value} aria-label={t('base')} data-tip={t('base')} onClick={() => onPick(undefined)} />
      {SWATCHES.map(([c, name]) => (
        <button key={c} type="button" className={styles.dot} style={{ background: c }} aria-pressed={value === c} aria-label={t(name)} data-tip={t(name)} onClick={() => onPick(c)} />
      ))}
      <label className={styles.own} data-on={own || undefined}>
        <i style={own ? { background: value } : undefined} />
        {t('own')}
        <input type="color" value={value ?? '#2563eb'} onChange={(e) => onPick(e.target.value)} />
      </label>
      {children}
    </span>
  );
}
