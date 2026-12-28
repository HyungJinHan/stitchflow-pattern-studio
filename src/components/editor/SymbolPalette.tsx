'use client';

import { DRAG_MIME } from '@/components/chart/ChartCanvas';
import { StitchGlyph } from '@/components/chart/StitchGlyph';
import { patternTextFocused, requestInsertStitch } from '@/lib/client/patternInsert';
import { ALL_SYMS, STITCHES, STITCH_GROUPS, aliasesOf, glyphHeight } from '@/lib/crochet/stitches';
import { blankCustom, categoryName, newCustomId } from '@/lib/crochet/custom';
import type { ChartLayout } from '@/lib/crochet/layout';
import { drawnHeight } from '@/lib/crochet/placement';
import type { CustomSymbol, StitchId } from '@/lib/crochet/types';
import { useConfirm } from '@/components/ui/confirm';
import { CustomSymbolDialog } from './CustomSymbolDialog';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Bone } from '@/components/feedback/Bone';
import styles from './SymbolPalette.module.css';
import { FoldHead } from '@/components/common/FoldHead';
import { useTranslations } from 'next-intl';
import { parseJson, useStoredState } from '@/hooks/useStoredState';
import { LineIcon } from '@/components/common/LineIcon';

/** 내 기호 (편집 화면만 — 소개 페이지 체험에는 없다) */
export interface PaletteCustom {
  symbols: CustomSymbol[];
  usage: Record<string, string[]>;
  /** DB 표가 준비됐는지 (마이그레이션 0003) */
  setup: boolean;
  /** 목록을 다 받았는지 — 받는 동안은 자리를 흐린 막대로 */
  loaded: boolean;
  save: (s: CustomSymbol) => Promise<unknown>;
  remove: (id: string) => Promise<void>;
}

interface Props {
  tool: StitchId | null;
  onToolChange: (t: StitchId | null) => void;
  /** 지금 파트 도안에서 쓴 기호 (맨 위에 따로 모은다) */
  used?: StitchId[];
  /** 이 기호만 보인다 (소개 페이지 체험: 기초 7개) — 「이 도안」 묶음 없이 */
  only?: readonly StitchId[];
  /** 팔레트 맨 아래 안내 한 줄 */
  note?: string;
  custom?: PaletteCustom;
  /** 지금 도식 — 기호 고치기 칸을 실제 길이대로 보여 준다 */
  layout?: ChartLayout | null;
}

const OPEN_KEY = 'stitchflow:paletteOpen';
/** 좁은 화면에서 마지막으로 고른 분류 탭 */
const TAB_KEY = 'stitchflow:paletteTab';
/** 처음엔 기본 · 늘리기 · 줄이기 · 내 기호만 펼친다 (직접 만든 분류도 펼친다) */
const DEFAULT_OPEN: Record<string, boolean> = { used: true, mine: true, basic: true, incdec: true, cluster: false, post: false, cross: false, pattern: false };
/** 저장된 펼침은 기본값 위에 덮는다 (새 분류가 생겨도 기본값을 따른다) */
const parseOpen = (raw: string): Record<string, boolean> | undefined => {
  const v = parseJson(raw);
  return v && typeof v === 'object' ? { ...DEFAULT_OPEN, ...(v as Record<string, boolean>) } : undefined;
};
const isOpen = (open: Record<string, boolean>, id: string) => open[id] ?? id.startsWith('cat:');

interface Group {
  id: string;
  title: string;
  syms: StitchId[];
}

/** 찾기 — 이름 · 짧은 이름 · 서술형에서 읽는 이름에 들어 있으면 */
function matches(sym: StitchId, q: string): boolean {
  const w = q.replace(/\s+/g, '').toLowerCase();
  const names = [STITCHES[sym].name, STITCHES[sym].short, ...aliasesOf(sym)];
  return names.some((n) => n.replace(/\s+/g, '').toLowerCase().includes(w));
}

/**
 * 기호 팔레트: 끌어서 놓거나, 눌러서 도구로 선택한 뒤 도안을 탭 (12-14 형진님 권장안)
 *  - 분류별로 묶고 제목을 누르면 접고 펼친다 (기기에 기억)
 *  - 한 줄에 2개
 *  - 「이 도안」 = 지금 파트에서 쓴 기호를 맨 위에
 *  - 서술형 도안 칸에 커서가 있을 때 누르면 커서 자리에 뜨기 이름을 넣는다 (문의 #40)
 *  - 좁은 화면(휴대폰)은 이모지 키보드처럼 위에 분류 탭, 아래에 고른 분류의 기호 한 줄 (12-14 형진님 권장안)
 *  - 내 기호 (목업 16): 직접 만든 분류 → 내 기호 → 앱 분류(골라 둔 내 기호는 끝에) 순, 내 기호는 ★ · 우클릭 메뉴, 맨 위 찾기 칸
 */
export function SymbolPalette({ tool, onToolChange, used = [], only, note, custom, layout }: Props) {
  const t = useTranslations('editor');
  const ts = useTranslations('symbol');
  const confirm = useConfirm();
  const [open, setOpen] = useStoredState(OPEN_KEY, DEFAULT_OPEN, parseOpen, JSON.stringify);
  /** null = 아직 고른 적 없음 → 「이 도안」(없으면 「기본」) */
  const [tab, pickTab] = useStoredState<string | null>(TAB_KEY, null, (raw) => raw || undefined, (v) => v ?? '');
  const [query, setQuery] = useState('');
  const [mSearch, setMSearch] = useState(false);
  const [dialog, setDialog] = useState<{ symbol: CustomSymbol; editing: boolean } | null>(null);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const press = useRef<number | null>(null);

  const toggle = (id: string) => setOpen((o) => ({ ...o, [id]: !isOpen(o, id) }));

  // 메뉴는 바깥을 누르거나 Esc 로 닫는다
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close, true);
    };
  }, [menu]);

  const library = custom?.symbols ?? [];
  const customIds = new Set<string>(library.map((s) => s.id));
  const customIn = (group: string) => library.filter((s) => s.group === group).map((s) => s.id as StitchId);
  const usedSyms = [...ALL_SYMS.filter((s) => used.includes(s)), ...used.filter((s) => customIds.has(s))];
  const cats = [...new Set(library.flatMap((s) => (categoryName(s.group) ? [s.group] : [])))];
  const mine = customIn('');
  const pending = !!custom && !custom.loaded;

  let groups: Group[];
  if (only) {
    groups = STITCH_GROUPS.map((g) => ({ ...g, syms: g.syms.filter((s) => only.includes(s)) })).filter((g) => g.syms.length > 0);
  } else if (query.trim()) {
    const all: StitchId[] = [...ALL_SYMS, ...library.map((s) => s.id)];
    groups = [{ id: 'found', title: ts('found'), syms: all.filter((s) => matches(s, query)) }];
  } else {
    groups = [
      ...(usedSyms.length ? [{ id: 'used', title: t('paletteUsed'), syms: usedSyms }] : []),
      ...cats.map((c) => ({ id: c, title: `★ ${categoryName(c)}`, syms: customIn(c) })),
      ...(custom && (mine.length || pending) ? [{ id: 'mine', title: ts('groupMine'), syms: mine }] : []),
      ...STITCH_GROUPS.map((g) => ({ ...g, syms: [...g.syms, ...customIn(g.id)] })),
    ];
  }
  const current = groups.find((g) => g.id === tab) ?? groups[0];

  const openMenu = (id: string, x: number, y: number) => setMenu({ id, x, y });
  const startCreate = () => setDialog({ symbol: blankCustom(), editing: false });
  const startEdit = (id: string) => {
    const s = library.find((x) => x.id === id);
    if (s) setDialog({ symbol: s, editing: true });
  };
  const startCopy = (id: string) => {
    const s = library.find((x) => x.id === id);
    if (s) setDialog({ symbol: { ...s, id: newCustomId(), name: s.name + ts('copySuffix'), short: s.short + '2' }, editing: false });
  };
  const askDelete = async (id: string) => {
    const s = library.find((x) => x.id === id);
    if (!s || !custom) return;
    const titles = custom.usage[id] ?? [];
    const ok = await confirm({
      title: ts('deleteTitle', { name: s.name }),
      description: titles.length ? ts('deleteUsed', { n: titles.length, titles: titles.join(' · ') }) : ts('deleteUnused'),
      action: ts('deleteAction'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await custom.remove(id);
      if (tool === id) onToolChange(null);
      toast.success(ts('deleted', { name: s.name }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  };

  const item = (sym: StitchId) => {
    const mineItem = customIds.has(sym);
    return (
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
          // 휴대폰: 내 기호를 길게 누르면 메뉴
          if (mineItem && e.pointerType !== 'mouse') {
            const { clientX, clientY } = e;
            press.current = window.setTimeout(() => {
              press.current = -1;
              openMenu(sym, clientX, clientY);
            }, 550);
          }
        }}
        onPointerUp={() => press.current && press.current > 0 && window.clearTimeout(press.current)}
        onPointerLeave={() => press.current && press.current > 0 && window.clearTimeout(press.current)}
        onContextMenu={(e) => {
          if (!mineItem) return;
          e.preventDefault();
          openMenu(sym, e.clientX, e.clientY);
        }}
        onClick={() => {
          if (press.current === -1) {
            press.current = null;
            return;
          }
          if (requestInsertStitch(sym)) return;
          onToolChange(tool === sym ? null : sym);
        }}
        data-tip={mineItem ? `${t('paletteTip', { name: STITCHES[sym].name })} · ${ts('customTip')}` : t('paletteTip', { name: STITCHES[sym].name })}
      >
        <svg width="30" height="30" viewBox="-15 -15 30 30" aria-hidden>
          <StitchGlyph sym={sym} h={glyphHeight(sym)} spread={12} />
        </svg>
        <span>{STITCHES[sym].short}</span>
        {mineItem && <i className={styles.star} aria-hidden>★</i>}
      </button>
    );
  };
  const bones = [0, 1].map((i) => <Bone key={i} h={52} className={styles.bone} />);
  const makeButton = custom && (
    <button type="button" className={styles.make} onClick={startCreate} data-tip={custom.setup ? undefined : ts('setupNeeded')}>
      {ts('makeButton')}
    </button>
  );

  return (
    <>
      {/* 좁은 화면: 분류 탭 + 기호 한 줄 */}
      <div className={styles.mobile}>
        {mSearch ? (
          <label className={`${styles.search} ${styles.mSearch}`} data-on>
            <LineIcon e="🔍" />
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={ts('search')} aria-label={ts('search')} />
            <button type="button" aria-label={ts('searchClear')} onClick={() => (setQuery(''), setMSearch(false))}>
              ✕
            </button>
          </label>
        ) : (
        <div className={styles.tabs} role="tablist" aria-label={t('paletteGroups')}>
          {!only && (
            <button type="button" className={styles.tab} aria-label={ts('search')} onClick={() => setMSearch(true)}>
              <LineIcon e="🔍" />
            </button>
          )}
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={g.id === current?.id}
              className={styles.tab}
              onClick={() => pickTab(g.id)}
            >
              {g.title}
              {!(g.id === 'mine' && pending) && <small>{g.syms.length}</small>}
            </button>
          ))}
        </div>
        )}
        <div className={styles.row} role="tabpanel" aria-label={current?.title}>
          {current?.syms.map(item)}
          {current?.id === 'mine' && pending && bones}
          {current?.id === 'found' && current.syms.length === 0 && <p className={styles.note}>{ts('notFound')}</p>}
          {current?.id !== 'found' && makeButton}
        </div>
      </div>
      {/* 넓은 화면: 세로 팔레트, 분류를 접고 펼친다 */}
      <div className={styles.palette}>
        <div className={styles.title}>{t('paletteTitle')}</div>
        {!only && (
          <label className={styles.search} data-on={query ? true : undefined}>
            <LineIcon e="🔍" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={ts('search')} aria-label={ts('search')} onKeyDown={(e) => e.key === 'Escape' && setQuery('')} />
            {query && (
              <button type="button" aria-label={ts('searchClear')} onClick={() => setQuery('')}>
                ✕
              </button>
            )}
          </label>
        )}
        {groups.map((g) => (
          <section key={g.id} className={styles.group}>
            <FoldHead open={g.id === 'found' || isOpen(open, g.id)} onToggle={() => toggle(g.id)} title={g.title} count={g.id === 'mine' && pending ? undefined : g.syms.length} />
            {(g.id === 'found' || isOpen(open, g.id)) && (
              <div className={styles.grid}>
                {g.syms.map(item)}
                {g.id === 'mine' && pending && bones}
                {g.id === 'mine' && makeButton}
              </div>
            )}
            {g.id === 'found' && g.syms.length === 0 && <p className={styles.note}>{ts('notFound')}</p>}
          </section>
        ))}
        {!query && !groups.some((g) => g.id === 'mine') && makeButton}
        {note && <p className={styles.note}>{note}</p>}
      </div>
      {menu && (
        <div className={styles.menu} style={{ left: menu.x, top: menu.y }} role="menu" onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" role="menuitem" onClick={() => (setMenu(null), startEdit(menu.id))}><LineIcon e="✏" /> {ts('menuEdit')}</button>
          <button type="button" role="menuitem" onClick={() => (setMenu(null), startCopy(menu.id))}>⧉ {ts('menuCopy')}</button>
          <hr />
          <button type="button" role="menuitem" className={styles.danger} onClick={() => (setMenu(null), void askDelete(menu.id))}><LineIcon e="🗑" /> {ts('menuDelete')}</button>
        </div>
      )}
      {dialog && custom && (
        <CustomSymbolDialog
          initial={dialog.symbol}
          editing={dialog.editing}
          library={library}
          drawnH={drawnHeight(layout, dialog.symbol.id)}
          usedIn={custom.usage[dialog.symbol.id]?.length ?? 0}
          onClose={() => setDialog(null)}
          onSave={custom.save}
        />
      )}
    </>
  );
}
