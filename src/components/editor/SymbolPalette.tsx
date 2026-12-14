'use client';

import { useEffect, useRef, useState } from 'react';
import { DRAG_MIME } from '@/components/chart/ChartCanvas';
import { StitchGlyph } from '@/components/chart/StitchGlyph';
import { ALL_SYMS, STITCHES, STITCH_GROUPS, glyphHeight } from '@/lib/crochet/stitches';
import type { StitchId } from '@/lib/crochet/types';
import styles from './SymbolPalette.module.css';

interface Props {
  tool: StitchId | null;
  onToolChange: (t: StitchId | null) => void;
  /** 지금 파트 도안에서 쓴 기호 (맨 위에 따로 모은다) */
  used?: StitchId[];
}

const OPEN_KEY = 'stitchflow:paletteOpen';
/** 처음엔 기본 · 늘리기 · 줄이기만 펼친다 (예전 팔레트에 있던 기호들) */
const DEFAULT_OPEN: Record<string, boolean> = { used: true, basic: true, incdec: true, cluster: false, post: false };

/**
 * 기호 팔레트: 끌어서 놓거나, 눌러서 도구로 선택한 뒤 도안을 탭 (12-14 형진님 권장안)
 *  - 분류별로 묶고 제목을 누르면 접고 펼친다 (기기에 기억)
 *  - 한 줄에 2개
 *  - «이 도안» = 지금 파트에서 쓴 기호를 맨 위에
 */
export function SymbolPalette({ tool, onToolChange, used = [] }: Props) {
  const [open, setOpen] = useState(DEFAULT_OPEN);
  const boxRef = useRef<HTMLDivElement>(null);
  /** 아래(좁은 화면은 오른쪽)에 기호가 더 있으면 끝에 페이드를 깐다 */
  const [more, setMore] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(OPEN_KEY) ?? 'null');
      if (saved && typeof saved === 'object') setOpen((o) => ({ ...o, ...saved }));
    } catch {
      /* 저장값이 깨졌으면 기본값 */
    }
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const check = () =>
      setMore(
        el.scrollTop + el.clientHeight < el.scrollHeight - 2 || el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
      );
    check();
    el.addEventListener('scroll', check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', check);
      ro.disconnect();
    };
  }, [open, used.length]);

  const toggle = (id: string) =>
    setOpen((o) => {
      const next = { ...o, [id]: !o[id] };
      try {
        localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      } catch {
        /* 저장 못 해도 화면은 바뀐다 */
      }
      return next;
    });

  const usedSyms = ALL_SYMS.filter((s) => used.includes(s));
  const groups = [...(usedSyms.length ? [{ id: 'used', title: '이 도안', syms: usedSyms }] : []), ...STITCH_GROUPS];

  return (
    <div ref={boxRef} className={styles.palette}>
      <div className={styles.title}>기호</div>
      {groups.map((g) => (
        <section key={g.id} className={styles.group}>
          <button type="button" className={styles.groupHead} aria-expanded={!!open[g.id]} onClick={() => toggle(g.id)}>
            <span className={styles.caret} aria-hidden>
              ▸
            </span>
            {g.title}
            <small>{g.syms.length}</small>
          </button>
          {open[g.id] && (
            <div className={styles.grid}>
              {g.syms.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  draggable
                  className={`${styles.item} ${tool === sym ? styles.active : ''}`}
                  onDragStart={(e) => {
                    e.dataTransfer.setData(DRAG_MIME, sym);
                    e.dataTransfer.setData('text/plain', sym);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  onClick={() => onToolChange(tool === sym ? null : sym)}
                  title={`${STITCHES[sym].name} — 끌어서 놓거나 눌러서 선택`}
                >
                  <svg width="30" height="30" viewBox="-15 -15 30 30" aria-hidden>
                    <StitchGlyph sym={sym} h={glyphHeight(sym)} spread={12} />
                  </svg>
                  <span>{STITCHES[sym].short}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      ))}
      {more && <div className={styles.moreFade} aria-hidden />}
    </div>
  );
}
