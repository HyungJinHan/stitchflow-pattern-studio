'use client';

import { DRAG_MIME } from '@/components/chart/ChartCanvas';
import { StitchGlyph } from '@/components/chart/StitchGlyph';
import { STITCHES, SYM_ORDER } from '@/lib/crochet/stitches';
import type { StitchId } from '@/lib/crochet/types';
import styles from './SymbolPalette.module.css';

interface Props {
  tool: StitchId | null;
  onToolChange: (t: StitchId | null) => void;
}

/** 기호 팔레트: 끌어서 놓거나, 눌러서 도구로 선택한 뒤 도안을 탭 */
export function SymbolPalette({ tool, onToolChange }: Props) {
  return (
    <div className={styles.palette}>
      <div className={styles.title}>기호</div>
      {SYM_ORDER.map((sym) => (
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
            <StitchGlyph sym={sym} h={sym === 'tr' ? 24 : sym.startsWith('dc') ? 22 : 18} spread={12} />
          </svg>
          <span>{STITCHES[sym].short}</span>
        </button>
      ))}
    </div>
  );
}
