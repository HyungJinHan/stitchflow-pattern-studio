'use client';

import { useTranslations } from 'next-intl';
import { Check, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import styles from './Studio.module.css';

interface Props {
  /** 지금 단 (0부터). total 과 같으면 모두 다 뜸 */
  cur: number;
  total: number;
  /** 지금 단 이름 숫자 (도안에 적힌 번호, 범위면 «3~5») */
  number: string;
  summary: string;
  count: number | null;
  onPrev: () => void;
  onDone: () => void;
}

/** 뜨는 중 모드 — 도식 아래에 떠 있는 진행 바: 이전 단 · 지금 단 · 진행 점 · 다 떴어요 */
export function KnitBar({ cur, total, number, summary, count, onPrev, onDone }: Props) {
  const t = useTranslations('knit');
  const finished = cur >= total;
  return (
    <div className={styles.knitBar} role="group" aria-label={t('barLabel')}>
      <Button variant="outline" className={styles.knitPrev} onClick={onPrev} disabled={cur <= 0} aria-label={t('prev')}>
        <ChevronLeft />
        <span className={styles.knitLong}>{t('prev')}</span>
      </Button>
      <div className={styles.knitNow}>
        {finished ? (
          <>
            <b>{t('finished')}</b>
            <span className={styles.knitSum}>{t('finishedSub')}</span>
          </>
        ) : (
          <>
            <span>
              <b>{t('round', { n: number })}</b> <span className={styles.knitOf}>{t('of', { n: total })}</span>
            </span>
            <span className={styles.knitSum}>
              {summary}
              {count != null && <span className={styles.knitLong}> · {t('count', { n: count })}</span>}
            </span>
          </>
        )}
        <span className={styles.knitDots} aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} data-s={i < cur ? 'done' : i === cur ? 'cur' : 'todo'} />
          ))}
        </span>
      </div>
      <Button className={styles.knitDone} onClick={onDone} disabled={finished}>
        <span className={styles.knitLong}>{t('done', { n: number })}</span>
        <span className={styles.knitShort}>{t('doneShort', { n: number })}</span>
        <Check />
      </Button>
    </div>
  );
}
