'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { JOIN_START_LINE } from '@/lib/crochet/presets';
import { stitchWord } from '@/lib/crochet/serialize';
import type { AutoKind } from '@/lib/crochet/autoRounds';
import type { StitchId } from '@/lib/crochet/types';
import styles from './InsertPanel.module.css';

/** 시작 줄 — 도안 첫 줄 */
const START = ['시작: 매직링', '시작: 원형뜨기', '시작: 사슬 10코', JOIN_START_LINE];
/** 자주 쓰는 표현 (칩 이름 · 넣을 글) */
const PHRASES: [string, string][] = [
  ['반복 ( ) x', '(짧은뜨기 1, 늘리기 1) x 6'],
  ['뒷이랑', '뒷이랑 짧은뜨기 18코'],
  ['앞이랑', '앞이랑 짧은뜨기 18코'],
  ['기둥포함', '기둥포함 한길긴뜨기 11 (12코)'],
  ['한 코에', '(한길긴뜨기 1, 앞걸어뜨기 1 한 코에) x 12'],
  ['한 코에 하나씩', '한 코에 짧은뜨기 하나씩'],
];
/** 코 이름 · 기본 */
const BASIC: StitchId[] = ['sc', 'hdc', 'dc', 'tr', 'ch', 'sl', 'inc', 'dec', 'inc3'];

interface Props {
  /** 이 도안에서 쓴 코 (맨 위에) */
  used: StitchId[];
  /** 커서 자리에 글 넣기 */
  onInsert: (text: string) => void;
  /** 작성법의 코 이름 표 */
  onAllStitches: () => void;
  /** 자동으로 만들기 — 늘림 단 · 줄임 단 창 열기 */
  onAuto?: (kind: AutoKind) => void;
}

/**
 * «넣기 ▾» — 시작 줄 · 자주 쓰는 표현 · 코 이름을 한곳에 (문서 편집기의 «삽입» 메뉴처럼).
 *  넓은 화면은 버튼 위에 뜨는 판, 휴대폰은 아래에서 올라오는 시트.
 *  칩은 누를 때 입력란 포커스를 빼앗지 않는다 (커서 자리를 지킨다).
 */
export function InsertPanel({ used, onInsert, onAllStitches, onAuto }: Props) {
  const t = useTranslations('editor');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent) {
        if (e.key === 'Escape') setOpen(false);
        return;
      }
      if (e.target instanceof Node && box.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const keep = (e: React.PointerEvent) => e.preventDefault();
  const put = (text: string) => {
    onInsert(text);
    setOpen(false);
  };
  const chip = (label: string, text: string, key = label) => (
    <button key={key} type="button" className={styles.chip} onPointerDown={keep} onClick={() => put(text)}>
      {label}
    </button>
  );

  return (
    <div className={styles.wrap} ref={box}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-haspopup="dialog"
        onPointerDown={keep}
        onClick={() => setOpen((v) => !v)}
        data-tip={open ? undefined : t('insertTip')}
      >
        {t('insert')} <span aria-hidden>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <>
          <div className={styles.backdrop} aria-hidden onPointerDown={() => setOpen(false)} />
          <div className={styles.panel} role="dialog" aria-label={t('insertTitle')}>
            <div className={styles.head}>
              <b>{t('insertTitle')}</b>
              <button type="button" className={styles.close} onPointerDown={keep} onClick={() => setOpen(false)} aria-label={t('close')}>
                ✕
              </button>
            </div>
            {onAuto && (
              <Group title={t('secAuto')}>
                {(['inc', 'dec'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`${styles.chip} ${styles.autoChip}`}
                    onClick={() => {
                      setOpen(false);
                      onAuto(k);
                    }}
                  >
                    {t(k === 'inc' ? 'autoInc' : 'autoDec')}
                  </button>
                ))}
              </Group>
            )}
            <Group title={t('secStart')}>{START.map((s) => chip(s.replace('시작: ', ''), s))}</Group>
            <Group title={t('secPhrase')}>{PHRASES.map(([l, s]) => chip(l, s))}</Group>
            {used.length > 0 && <Group title={t('secUsed')}>{used.map((sym) => chip(stitchWord({ sym }), `${stitchWord({ sym })} `, sym))}</Group>}
            <Group
              title={t('secBasic')}
              side={
                <button
                  type="button"
                  className={styles.more}
                  onClick={() => {
                    setOpen(false);
                    onAllStitches();
                  }}
                >
                  {t('allStitches')}
                </button>
              }
            >
              {BASIC.filter((s) => !used.includes(s)).map((sym) => chip(stitchWord({ sym }), `${stitchWord({ sym })} `, sym))}
            </Group>
          </div>
        </>
      )}
    </div>
  );
}

function Group({ title, side, children }: { title: string; side?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={styles.group}>
      <div className={styles.groupHead}>
        <span>{title}</span>
        {side}
      </div>
      <div className={styles.chips}>{children}</div>
    </div>
  );
}
