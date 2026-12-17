'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Shape } from '@/lib/crochet/types';
import styles from './Panel.module.css';

/** 빈 도안의 시작 고르기 — 모양별 섹션 (key 는 PRESETS 키, join 은 다리 잇기 시작 줄) */
const START_GROUPS = [
  { key: 'circle', items: ['circle', 'amigurumi', 'ball', 'tube'] },
  { key: 'flat', items: ['flat', 'flatOneway', 'rib', 'ridge'] },
  { key: 'pattern', items: ['shell', 'popcorn', 'bobble'] },
  { key: 'etc', items: ['oval', 'ovalBag', 'square', 'join'] },
] as const;
type GroupKey = (typeof START_GROUPS)[number]['key'];
export type StartKey = (typeof START_GROUPS)[number]['items'][number];

/** 펼친 섹션 — 한 번 바꾸면 이 브라우저에 기억 (없으면 지금 파츠 모양의 섹션만) */
const KEY = 'stitchflow:startOpen';
const groupOf = (shape: Shape): GroupKey => (shape === 'circle' ? 'circle' : shape === 'flat' ? 'flat' : 'etc');

export function StartPicker({ shape, onPick }: { shape: Shape; onPick: (key: StartKey) => void }) {
  const t = useTranslations('editor');
  const [saved, setSaved] = useState<GroupKey[] | null>(null);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (Array.isArray(v)) setSaved(v.filter((k): k is GroupKey => START_GROUPS.some((g) => g.key === k)));
    } catch {
      // 망가진 값은 무시
    }
  }, []);
  const open = saved ?? [groupOf(shape)];
  const toggle = (k: GroupKey) => {
    const next = open.includes(k) ? open.filter((x) => x !== k) : [...open, k];
    setSaved(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  // 글칸 포커스를 그대로 둔다 — 휴대폰에서 포커스가 풀리며 칸이 움직여 누른 단추가 빗나가지 않게
  const keepFocus = (e: React.PointerEvent) => e.preventDefault();

  return (
    <div className={styles.starts}>
      <div className={styles.startsHead}>
        <b>{t('startTitle')}</b>
        <span>{t('startSub')}</span>
      </div>
      <div className={styles.startGroups}>
        {START_GROUPS.map((g) => {
          const isOpen = open.includes(g.key);
          const id = `start-${g.key}`;
          return (
            <div key={g.key} className={styles.startGroup}>
              <button type="button" className={styles.startHead} aria-expanded={isOpen} aria-controls={id} onPointerDown={keepFocus} onClick={() => toggle(g.key)}>
                <span className={styles.startChev} aria-hidden>
                  {isOpen ? '▾' : '▸'}
                </span>
                <b>{t(`startGroup.${g.key}`)}</b>
                <span className={styles.startCount}>{g.items.length}</span>
                {!isOpen && <span className={styles.startPeek}>{g.items.map((k) => t(`startChip.${k}`)).join(' · ')}</span>}
              </button>
              {isOpen && (
                <div id={id} className={styles.startChips} role="group" aria-label={t(`startGroup.${g.key}`)}>
                  {g.items.map((key) => (
                    <button key={key} type="button" className={styles.startChip} data-tip={t(`startDesc.${key}`)} onPointerDown={keepFocus} onClick={() => onPick(key)}>
                      {t(`startChip.${key}`)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
