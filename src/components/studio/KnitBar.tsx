'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, ChevronLeft, Minus, Plus } from 'lucide-react';
import { readStored, writeStored } from '@/lib/client/storage';
import { readStitch, stepStitch } from '@/lib/knit';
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
  /** 단마다 도안에 적힌 번호 (parsed.rounds 순서) — 번호를 쳐서 가기 */
  numbers: number[];
  /** 그 단(순서)으로 바로 가기 */
  onJump: (i: number) => void;
  /** 코 세기를 이 기기에 기억할 이름 (파츠마다) */
  stitchKey: string;
}

/** 뜨는 중 모드 — 도식 아래에 떠 있는 진행 바: 이전 단 · 지금 단 · 진행 점 · 다 떴어요 */
export function KnitBar({ cur, total, number, summary, count, onPrev, onDone, numbers, onJump, stitchKey }: Props) {
  const t = useTranslations('knit');
  const finished = cur >= total;
  // «3단 / 5단» 을 누르면 번호 칸 — 쳐서 Enter 로 그 단에
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [bad, setBad] = useState(false);
  const go = () => {
    const n = Number(draft);
    const i = numbers.indexOf(n);
    if (!Number.isInteger(n) || i < 0) return setBad(true);
    onJump(i);
    setTyping(false);
  };
  // 코 세기 — 단을 넘기면 0부터, 그 단 콧수에 닿으면 «다 떴어요» 가 반짝
  const [stitch, setStitch] = useState(0);
  useEffect(() => setStitch(readStitch(readStored(stitchKey), cur)), [stitchKey, cur]);
  const step = (d: number) => {
    const v = stepStitch(stitch, d, count);
    setStitch(v);
    writeStored(stitchKey, `${cur}:${v}`);
  };
  const ready = count != null && count > 0 && stitch >= count;
  const openTyping = () => {
    setDraft('');
    setBad(false);
    setTyping(true);
  };
  return (
    <div className={styles.knitBar} role="group" aria-label={t('barLabel')}>
      <Button variant="outline" className={styles.knitPrev} onClick={onPrev} disabled={cur <= 0} aria-label={t('prev')}>
        <ChevronLeft />
        <span className={styles.knitLong}>{t('prev')}</span>
      </Button>
      <div className={styles.knitNow}>
        {typing ? (
          <form
            className={styles.knitJump}
            onSubmit={(e) => {
              e.preventDefault();
              go();
            }}
          >
            <input
              autoFocus
              type="number"
              inputMode="numeric"
              min={1}
              value={draft}
              placeholder={number}
              aria-label={t('jumpLabel')}
              aria-invalid={bad || undefined}
              onChange={(e) => {
                setDraft(e.target.value);
                setBad(false);
              }}
              onKeyDown={(e) => e.key === 'Escape' && setTyping(false)}
              onBlur={() => !draft && setTyping(false)}
            />
            <span className={styles.knitOf}>{t('jumpUnit')}</span>
            <Button type="submit" size="sm">
              {t('jumpGo')}
            </Button>
            <span className={styles.knitSum} data-bad={bad || undefined}>
              {bad ? t('jumpBad', { first: numbers[0] ?? 1, last: numbers.at(-1) ?? 1 }) : t('jumpHint')}
            </span>
          </form>
        ) : finished ? (
          <>
            <button type="button" className={styles.knitNowBtn} onClick={openTyping} data-tip={t('jumpTip')}>
              <b>{t('finished')}</b>
            </button>
            <span className={styles.knitSum}>{t('finishedSub')}</span>
          </>
        ) : (
          <>
            <button type="button" className={styles.knitNowBtn} onClick={openTyping} data-tip={t('jumpTip')}>
              <b>{t('round', { n: number })}</b> <span className={styles.knitOf}>{t('of', { n: total })}</span>
            </button>
            <span className={styles.knitSum}>
              {summary}
              {count != null && <span className={styles.knitLong}> · {t('count', { n: count })}</span>}
            </span>
          </>
        )}
        {!typing && (
          <span className={styles.knitDots}>
            {Array.from({ length: total }, (_, i) => (
              <button
                key={i}
                type="button"
                tabIndex={-1}
                data-s={i < cur ? 'done' : i === cur ? 'cur' : 'todo'}
                aria-label={t('round', { n: numbers[i] ?? i + 1 })}
                data-tip={t('round', { n: numbers[i] ?? i + 1 })}
                onClick={() => onJump(i)}
              />
            ))}
          </span>
        )}
      </div>
      {!finished && (
        <div className={styles.knitCount} role="group" aria-label={t('stitchLabel')}>
          <Button variant="ghost" className={styles.knitStep} onClick={() => step(-1)} disabled={stitch <= 0} aria-label={t('stitchMinus')}>
            <Minus />
          </Button>
          <span className={styles.knitCountNow} aria-live="polite">
            <span>
              <b>{stitch}</b>
              {count != null && <span className={styles.knitOf}> / {count}</span>}
            </span>
            <small>{t('stitchName')}</small>
          </span>
          <Button variant="ghost" className={styles.knitStep} onClick={() => step(1)} disabled={ready} aria-label={t('stitchPlus')}>
            <Plus />
          </Button>
        </div>
      )}
      <Button className={styles.knitDone} onClick={onDone} disabled={finished} data-ready={ready || undefined}>
        <span className={styles.knitLong}>{t('done', { n: number })}</span>
        <span className={styles.knitShort}>{t('doneShort', { n: number })}</span>
        <Check />
      </Button>
    </div>
  );
}
