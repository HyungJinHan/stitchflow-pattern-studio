'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { CompactChange } from '@/lib/crochet/compact';
import { Dialog } from './Dialog';
import styles from './CompactDialog.module.css';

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

  const kept = [...(keptRounds.length ? [`${keptRounds.join(' · ')} (이미 짧음)`] : []), ...(memo ? [`📝 메모 ${memo}줄`] : [])];

  return (
    <Dialog open={open} onClose={onClose} title="반복 줄여 쓰기" medium>
      <p className={styles.sub}>
        풀어 쓴 반복을 «( … ) x 횟수» 로 다시 적습니다. 다시 해석해 <b>코의 종류 · 순서가 똑같은 줄만</b> 바꿉니다.
        <br />
        빨간 줄(원문)이 길어 잘리면 마우스를 올려 전체를 볼 수 있어요.
      </p>
      <div className={styles.list}>
        {changes.map((c) => {
          const on = !off.has(c.index);
          return (
            <div key={c.index} className={`${styles.item} ${on ? '' : styles.skip}`}>
              <label className={styles.head}>
                <Checkbox checked={on} onCheckedChange={() => toggle(c.index)} aria-label={`${c.label} 바꾸기`} />
                {c.label}
                <span className={styles.count}>
                  {c.before.trim().length}자 → {c.after.length}자
                </span>
              </label>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className={styles.before}>{c.before.trim()}</div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className={styles.tip}>
                  <b>원문 · {c.label}</b>
                  {c.before.trim()}
                </TooltipContent>
              </Tooltip>
              <div className={styles.after}>{c.after}</div>
            </div>
          );
        })}
      </div>
      {kept.length > 0 && <p className={styles.kept}>그대로 두는 줄: 시작 줄 · {kept.join(' · ')}</p>}
      <div className={styles.foot}>
        <small>줄마다 체크를 끄면 그 줄은 바꾸지 않아요 · 바꾼 뒤 Ctrl(⌘)+Z 로 되돌리기</small>
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>
            취소
          </Button>
          <Button disabled={picked.length === 0} onClick={() => onApply(picked.map((c) => c.index))}>
            {picked.length}줄 바꾸기
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
