'use client';

import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { formatDate, monthCells, parseLooseDate, toIsoDate, todayIso } from '@/lib/workDate';
import styles from './Studio.module.css';

/**
 * 「뜬 날」 날짜 칸 — 누르면 달력이 펼쳐진다 (목업: 확인 피드백 4).
 * 브라우저 기본 날짜 칸은 언어마다 «12/10/2026 · mm/dd/yyyy» 처럼 모양이 달라 앱 모양으로 직접 그린다.
 * 예전에 글로 적은 값은 읽을 수 있으면 날짜로 보이고, 못 읽으면 글 그대로 흐리게 보인다.
 */
export function DateField({
  id,
  value,
  label,
  placeholder,
  align = 'left',
  onPick,
}: {
  id: string;
  value: string | undefined;
  label: string;
  placeholder: string;
  align?: 'left' | 'right';
  /** 고른 날짜(YYYY-MM-DD) · 지우면 '' */
  onPick: (iso: string) => void;
}) {
  const t = useTranslations('info.cal');
  const iso = parseLooseDate(value);
  const today = todayIso();
  const [open, setOpen] = useState(false);
  const base = iso ?? today;
  const [view, setView] = useState({ y: +base.slice(0, 4), m: +base.slice(5, 7) });
  const box = useRef<HTMLDivElement>(null);

  // 바깥을 누르거나 Esc 면 닫는다
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key, true);
    };
  }, [open]);

  const toggle = () => {
    if (!open) setView({ y: +base.slice(0, 4), m: +base.slice(5, 7) });
    setOpen(!open);
  };
  const move = (d: number) => setView(({ y, m }) => (m + d < 1 ? { y: y - 1, m: 12 } : m + d > 12 ? { y: y + 1, m: 1 } : { y, m: m + d }));
  const pick = (v: string) => {
    onPick(v);
    setOpen(false);
  };
  const shown = iso ? formatDate(iso) : value?.trim() || '';

  return (
    <div ref={box} className={styles.dateWrap}>
      <button
        type="button"
        id={id}
        className={styles.dateBtn}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-empty={!shown || undefined}
        data-raw={(shown && !iso) || undefined}
        title={shown && !iso ? t('rawTip') : undefined}
        onClick={toggle}
      >
        <CalendarDays aria-hidden />
        <span>{shown || placeholder}</span>
      </button>
      {open && (
        <div className={styles.cal} data-align={align} role="dialog" aria-label={label}>
          <div className={styles.calHead}>
            <button type="button" className={styles.calNav} aria-label={t('prev')} onClick={() => move(-1)}>
              <ChevronLeft aria-hidden />
            </button>
            <b>{t('month', { y: view.y, m: view.m })}</b>
            <button type="button" className={styles.calNav} aria-label={t('next')} onClick={() => move(1)}>
              <ChevronRight aria-hidden />
            </button>
          </div>
          <div className={styles.calGrid}>
            {t('week')
              .split(',')
              .map((w, i) => (
                <span key={w} className={styles.calWeek} data-sun={i === 0 || undefined}>
                  {w}
                </span>
              ))}
            {monthCells(view.y, view.m).map((d, i) => {
              if (d == null) return <span key={`e${i}`} />;
              const v = toIsoDate(view.y, view.m, d);
              return (
                <button
                  key={v}
                  type="button"
                  className={styles.calDay}
                  data-on={v === iso || undefined}
                  data-today={v === today || undefined}
                  aria-pressed={v === iso}
                  aria-label={formatDate(v)}
                  onClick={() => pick(v)}
                >
                  {d}
                </button>
              );
            })}
          </div>
          <div className={styles.calFoot}>
            <button type="button" className={styles.calToday} onClick={() => pick(today)}>
              {t('today')}
            </button>
            <button type="button" className={styles.calClear} onClick={() => pick('')} disabled={!value}>
              {t('clear')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
