'use client';

import { DRAG_MIME } from '@/components/chart/ChartCanvas';
import { StitchGlyph } from '@/components/chart/StitchGlyph';
import { patternTextFocused, requestInsertStitch } from '@/lib/client/patternInsert';
import { ALL_SYMS, STITCHES, STITCH_GROUPS, glyphHeight } from '@/lib/crochet/stitches';
import type { StitchId } from '@/lib/crochet/types';
import styles from './SymbolPalette.module.css';
import { FoldHead } from '@/components/common/FoldHead';
import { useTranslations } from 'next-intl';
import { parseJson, useStoredState } from '@/hooks/useStoredState';

interface Props {
  tool: StitchId | null;
  onToolChange: (t: StitchId | null) => void;
  /** 지금 파트 도안에서 쓴 기호 (맨 위에 따로 모은다) */
  used?: StitchId[];
  /** 이 기호만 보인다 (소개 페이지 체험: 기초 7개) — «이 도안» 묶음 없이 */
  only?: readonly StitchId[];
  /** 팔레트 맨 아래 안내 한 줄 */
  note?: string;
}

const OPEN_KEY = 'stitchflow:paletteOpen';
/** 좁은 화면에서 마지막으로 고른 분류 탭 */
const TAB_KEY = 'stitchflow:paletteTab';
/** 처음엔 기본 · 늘리기 · 줄이기만 펼친다 (예전 팔레트에 있던 기호들) */
const DEFAULT_OPEN: Record<string, boolean> = { used: true, basic: true, incdec: true, cluster: false, post: false };
/** 저장된 펼침은 기본값 위에 덮는다 (새 분류가 생겨도 기본값을 따른다) */
const parseOpen = (raw: string): Record<string, boolean> | undefined => {
  const v = parseJson(raw);
  return v && typeof v === 'object' ? { ...DEFAULT_OPEN, ...(v as Record<string, boolean>) } : undefined;
};

/**
 * 기호 팔레트: 끌어서 놓거나, 눌러서 도구로 선택한 뒤 도안을 탭 (12-14 형진님 권장안)
 *  - 분류별로 묶고 제목을 누르면 접고 펼친다 (기기에 기억)
 *  - 한 줄에 2개
 *  - «이 도안» = 지금 파트에서 쓴 기호를 맨 위에
 *  - 서술형 도안 칸에 커서가 있을 때 누르면 커서 자리에 뜨기 이름을 넣는다 (문의 #40)
 *  - 좁은 화면(휴대폰)은 이모지 키보드처럼 위에 분류 탭, 아래에 고른 분류의 기호 한 줄 (12-14 형진님 권장안)
 */
export function SymbolPalette({ tool, onToolChange, used = [], only, note }: Props) {
  const t = useTranslations('editor');
  const [open, setOpen] = useStoredState(OPEN_KEY, DEFAULT_OPEN, parseOpen, JSON.stringify);
  /** null = 아직 고른 적 없음 → «이 도안»(없으면 «기본») */
  const [tab, pickTab] = useStoredState<string | null>(TAB_KEY, null, (raw) => raw || undefined, (v) => v ?? '');

  const toggle = (id: string) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  const usedSyms = ALL_SYMS.filter((s) => used.includes(s));
  const groups = only
    ? STITCH_GROUPS.map((g) => ({ ...g, syms: g.syms.filter((s) => only.includes(s)) })).filter((g) => g.syms.length > 0)
    : [...(usedSyms.length ? [{ id: 'used', title: t('paletteUsed'), syms: usedSyms }] : []), ...STITCH_GROUPS];
  const current = groups.find((g) => g.id === tab) ?? groups[0];

  const item = (sym: StitchId) => (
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
      // 서술형 도안 칸에 커서가 있으면 커서를 뺏지 않고(누르는 순간 포커스 유지) 글에 넣는다 (문의 #40)
      onPointerDown={(e) => {
        if (patternTextFocused()) e.preventDefault();
      }}
      onClick={() => {
        if (requestInsertStitch(sym)) return;
        onToolChange(tool === sym ? null : sym);
      }}
      data-tip={t('paletteTip', { name: STITCHES[sym].name })}
    >
      <svg width="30" height="30" viewBox="-15 -15 30 30" aria-hidden>
        <StitchGlyph sym={sym} h={glyphHeight(sym)} spread={12} />
      </svg>
      <span>{STITCHES[sym].short}</span>
    </button>
  );

  return (
    <>
      {/* 좁은 화면: 분류 탭 + 기호 한 줄 */}
      <div className={styles.mobile}>
        <div className={styles.tabs} role="tablist" aria-label={t('paletteGroups')}>
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={g.id === current.id}
              className={styles.tab}
              onClick={() => pickTab(g.id)}
            >
              {g.title}
              <small>{g.syms.length}</small>
            </button>
          ))}
        </div>
        <div className={styles.row} role="tabpanel" aria-label={current.title}>
          {current.syms.map(item)}
        </div>
      </div>
      {/* 넓은 화면: 세로 팔레트, 분류를 접고 펼친다 */}
      <div className={styles.palette}>
        <div className={styles.title}>{t('paletteTitle')}</div>
        {groups.map((g) => (
          <section key={g.id} className={styles.group}>
            <FoldHead open={!!open[g.id]} onToggle={() => toggle(g.id)} title={g.title} count={g.syms.length} />
            {open[g.id] && (
              <div className={styles.grid}>
                {g.syms.map(item)}
              </div>
            )}
          </section>
        ))}
        {note && <p className={styles.note}>{note}</p>}
      </div>
    </>
  );
}
