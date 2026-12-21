'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Ruler } from 'lucide-react';
import type { Gauge, SizeResult } from '@/lib/crochet/gauge';
import styles from './Studio.module.css';

/** 게이지 칸 바로 아래 — 지금 파츠가 몇 cm쯤 되는지 · 목표 cm 이면 몇 단 (목업 4) */
export function GaugeBox({ gauge, size, partLabel }: { gauge: Gauge | null; size: SizeResult | null; partLabel: string }) {
  const t = useTranslations('gauge');
  const [target, setTarget] = useState('10');
  if (!gauge) return <p className={styles.gaugeHint}>{t('hint')}</p>;
  if (!size) return <p className={styles.gaugeHint}>{t('noRounds')}</p>;
  const cm = parseFloat(target);
  const rev = cm > 0 && cm < 1000 ? size.reverse(cm) : null;
  return (
    <div className={styles.gaugeBox} role="status">
      <div className={styles.gaugeHead}>
        <b>
          <Ruler aria-hidden /> {t('title', { part: partLabel })}
        </b>
        <span>{t('base', { name: gauge.baseName })}</span>
      </div>
      <div className={styles.gaugeMain}>{size.main}</div>
      <div className={styles.gaugeNote}>{size.notes.join(' · ')}</div>
      {size.warn && <div className={styles.gaugeWarn}>{size.warn}</div>}
      <label className={styles.gaugeRev}>
        <span>{t('target', { what: size.target })}</span>
        <input type="number" inputMode="decimal" min={1} max={999} value={target} onChange={(e) => setTarget(e.target.value)} aria-label={t('targetLabel')} />
        <span>{t('cmTo')}</span>
        <span>
          {rev ? (
            <>
              <b>{t('rounds', { n: rev.rounds })}</b>
              {rev.stitches != null && ` · ${t('lastStitches', { n: rev.stitches })}`}
            </>
          ) : (
            '–'
          )}
        </span>
      </label>
    </div>
  );
}
