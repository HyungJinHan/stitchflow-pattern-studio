'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { CompactChange } from '@/lib/crochet/compact';
import { Keys } from '@/components/common/Keys';
import { useIsMac } from '@/hooks/useIsMac';
import { shortcutKeys } from '@/lib/client/shortcuts';
import { Dialog } from './Dialog';
import styles from './CompactDialog.module.css';
import { IconText } from '@/components/common/LineIcon';

/** ⇣ 반복 줄여 쓰기 — 바뀔 줄을 전 → 후로 먼저 보여 주고, 고른 줄만 바꾼다 */
export function CompactDialog({
  open,
  changes,
  keptRounds,
  memo,
  onClose,
  onApply,
}: {
  open: boolean;
  changes: CompactChange[];
  keptRounds: string[];
  memo: number;
  onClose: () => void;
  /** 고른 줄 (CompactChange.index) */
  onApply: (indexes: number[]) => void;
}) {
  const t = useTranslations('compact');
  const mac = useIsMac();
  const tc = useTranslations('common');
  const [off, setOff] = useState<Set<number>>(new Set());
  useEffect(() => {
    if (open) setOff(new Set());
  }, [open]);
  const picked = changes.filter((c) => !off.has(c.index));
  const toggle = (i: number) =>
    setOff((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  const kept = [...(keptRounds.length ? [t('alreadyShort', { rounds: keptRounds.join(' · ') })] : []), ...(memo ? [t('memo', { count: memo })] : [])];

  return (
    <Dialog open={open} onClose={onClose} title={t('title')} medium>
      <p className={styles.sub}>
        {t.rich('sub', { b: (c) => <b>{c}</b> })}
        <br />
        {t('hoverHint')}
      </p>
      <div className={styles.list}>
        {changes.map((c) => {
          const on = !off.has(c.index);
          return (
            <div key={c.index} className={`${styles.item} ${on ? '' : styles.skip}`}>
              <label className={styles.head}>
                <Checkbox checked={on} onCheckedChange={() => toggle(c.index)} aria-label={t('toggle', { label: c.label })} />
                {c.label}
                <span className={styles.count}>
                  {t('chars', { before: c.before.trim().length, after: c.after.length })}
                </span>
              </label>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className={styles.before}>{c.before.trim()}</div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className={styles.tip}>
                  <b>{t('original', { label: c.label })}</b>
                  {c.before.trim()}
                </TooltipContent>
              </Tooltip>
              <div className={styles.after}>{c.after}</div>
            </div>
          );
        })}
      </div>
      {kept.length > 0 && <p className={styles.kept}><IconText text={t('kept', { list: kept.join(' · ') })} /></p>}
      <div className={styles.foot}>
        <small>{t.rich('foot', { undo: () => <Keys keys={shortcutKeys('undo', mac)} /> })}</small>
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button disabled={picked.length === 0} onClick={() => onApply(picked.map((c) => c.index))}>
            {t('apply', { count: picked.length })}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
