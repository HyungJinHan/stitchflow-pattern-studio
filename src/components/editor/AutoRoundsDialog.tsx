'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog } from '@/components/dialogs/Dialog';
import { Stepper } from '@/components/common/Stepper';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { autoRounds, maxRounds, type AutoBase, type AutoKind } from '@/lib/crochet/autoRounds';
import { stitchWord } from '@/lib/crochet/serialize';
import styles from './AutoRoundsDialog.module.css';

const BASES: AutoBase[] = ['sc', 'hdc', 'dc'];

interface Props {
  /** 열린 창 (늘림 · 줄임) — null 이면 닫힘 */
  kind: AutoKind | null;
  onClose: () => void;
  /** 이어서 만들 앞 단 번호 · 콧수 (단이 없으면 0) */
  lastNo: number;
  lastCount: number;
  /** 만든 줄들을 도안 끝에 */
  onInsert: (lines: string[], kind: AutoKind) => void;
}

/** 넣기 › 자동으로 만들기 — 규칙적인 늘림 단 · 줄임 단을 한 번에 (목업 3) */
export function AutoRoundsDialog({ kind, onClose, lastNo, lastCount, onInsert }: Props) {
  const t = useTranslations('autoRounds');
  const [per, setPer] = useState(6);
  const [rounds, setRounds] = useState(4);
  const [base, setBase] = useState<AutoBase>('sc');
  const [stagger, setStagger] = useState(true);
  const k: AutoKind = kind ?? 'inc';

  // 열 때마다 기본값 (원형은 보통 한 단에 6코)
  useEffect(() => {
    if (!kind) return;
    setPer(6);
    setRounds(kind === 'inc' ? 4 : Math.max(1, Math.min(4, maxRounds('dec', lastCount, 6))));
  }, [kind, lastCount]);

  const perMax = Math.max(1, k === 'inc' ? Math.max(lastCount, 1) : Math.floor(lastCount / 2));
  const roundMax = Math.max(1, maxRounds(k, lastCount, per));
  const list = useMemo(
    () => (lastCount > 0 ? autoRounds({ kind: k, from: lastCount, startNo: lastNo + 1, per, rounds: Math.min(rounds, roundMax), base, stagger }) : []),
    [k, lastCount, lastNo, per, rounds, roundMax, base, stagger],
  );
  const last = list.at(-1);

  return (
    <Dialog open={kind !== null} onClose={onClose} title={t(k === 'inc' ? 'titleInc' : 'titleDec')} medium>
      <p className={styles.lead}>{lastCount > 0 ? t(k === 'inc' ? 'leadInc' : 'leadDec', { no: lastNo, count: lastCount }) : t('noRound')}</p>
      {lastCount > 0 && (
        <>
          <div className={styles.rows}>
            <span className={styles.label}>{t(k === 'inc' ? 'perInc' : 'perDec')}</span>
            <span className={styles.ctl}>
              <Stepper value={per} min={1} max={perMax} onStep={setPer} decLabel={t('less')} incLabel={t('more')}>
                <b className={styles.num}>{per}</b>
              </Stepper>
            </span>
            <span className={styles.label}>{t('rounds')}</span>
            <span className={styles.ctl}>
              <Stepper value={Math.min(rounds, roundMax)} min={1} max={roundMax} onStep={setRounds} decLabel={t('less')} incLabel={t('more')}>
                <b className={styles.num}>{Math.min(rounds, roundMax)}</b>
              </Stepper>
              {last && <span className={styles.range}>{t('range', { from: lastNo + 1, to: last.no, count: last.count })}</span>}
            </span>
            <span className={styles.label}>{t('base')}</span>
            <span className={styles.ctl}>
              {BASES.map((b) => (
                <button key={b} type="button" className={styles.chip} aria-pressed={base === b} onClick={() => setBase(b)}>
                  {stitchWord({ sym: b })}
                </button>
              ))}
            </span>
            <span className={styles.label}>{t(k === 'inc' ? 'spotInc' : 'spotDec')}</span>
            <label className={styles.check}>
              <Checkbox checked={stagger} onCheckedChange={(v) => setStagger(v === true)} />
              {t('stagger')} <span className={styles.hint}>{t('staggerHint')}</span>
            </label>
          </div>
          {list.length > 0 ? (
            <div className={styles.preview} aria-label={t('preview')}>
              {list.map((r) => (
                <div key={r.no}>
                  {r.no}단: {r.body} <span className={styles.count}>({r.count}코)</span>
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.empty}>{t('cannot')}</p>
          )}
        </>
      )}
      <div className={styles.foot}>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button
          type="button"
          disabled={list.length === 0}
          onClick={() => {
            onInsert(
              list.map((r) => r.line),
              k,
            );
            onClose();
          }}
        >
          {t('insert', { n: list.length })}
        </Button>
      </div>
    </Dialog>
  );
}
