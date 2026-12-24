'use client';

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, FlipHorizontal2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { toast } from 'sonner';
import { CustomGlyph, CustomPartGlyph, StitchGlyph } from '@/components/chart/StitchGlyph';
import { Dialog } from '@/components/dialogs/Dialog';
import { Segmented } from '@/components/common/Segmented';
import { Stepper } from '@/components/common/Stepper';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  CAT_PREFIX,
  CUSTOM_DESC_MAX,
  CUSTOM_LETTER_MAX,
  CUSTOM_NAME_MAX,
  CUSTOM_PARTS_MAX,
  CUSTOM_SHORT_MAX,
  MINE_GROUP,
  arrangeParts,
  autoFit,
  categoryName,
  nameConflict,
  newPart,
  snap,
  type Arrange,
  alignPart,
  centerParts,
  snapGuides,
  roughBox,
  extentOf,
  STROKE_HALF,
  type BoxOf,
  type LocalBox,
} from '@/lib/crochet/custom';
import { ALL_SYMS, STITCHES, STITCH_GROUPS, glyphHeight } from '@/lib/crochet/stitches';
import type { BuiltinId, CustomPart, CustomSymbol } from '@/lib/crochet/types';
import styles from './CustomSymbolDialog.module.css';

interface Props {
  /** 고칠 기호 (새로 만들 때는 빈 기호) */
  initial: CustomSymbol;
  /** 이미 목록에 있는 기호인지 (고치기) */
  editing: boolean;
  /** 이름 겹침 확인 · 분류 목록 */
  library: CustomSymbol[];
  /** 이 기호를 쓰는 작품 수 */
  usedIn: number;
  onClose: () => void;
  onSave: (s: CustomSymbol) => Promise<unknown>;
}

const MINE = '__mine';
const NEW_CAT = '__new';
/** 미리보기 한 칸 = 기호 좌표 1 (격자는 2칸마다 선) */
const VIEW = 16;
/** 평면 도식의 코 간격 (layout/flat 의 colGap) */
const COL_GAP = 19;
/** 고치는 칸의 가로 ÷ 세로 */
const VIEW_RATIO = 1.36;

/** 그려진 모양은 기호 종류 · 사슬 수로만 달라진다 */
const boxKey = (p: CustomPart, k: number) => `${p.sym}:${p.n ?? 1}:${k}`;
/** 선택 테두리 여백 */
const PAD = 0.4;

/** 내 기호 만들기 · 고치기 창 (목업 16) */
export function CustomSymbolDialog({ initial, editing, library, usedIn, onClose, onSave }: Props) {
  const t = useTranslations('symbol');
  const [draft, setDraft] = useState<CustomSymbol>(initial);
  const [sel, setSel] = useState<number | null>(initial.parts.length ? 0 : null);
  const [arrange, setArrange] = useState<Arrange>('side');
  const [picking, setPicking] = useState(initial.parts.length === 0 && initial.kind === 'parts');
  const [newCat, setNewCat] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // 도식에서 그리는 길이 배율 — 단 높이(layout 의 thicknessFor - 6)에 맞춘다. 고치는 칸도 도식과 같은 모양으로 그린다
  const K = (6 + 9 * Math.max(3, draft.height)) / 18;
  const base = (9 * K + STROKE_HALF) / K;
  // 양옆 앱 한길긴뜨기 자리 — 평면 도식의 코 간격(19)과 이 기호가 차지하는 아래 단 코 수로 정한다
  const sideX = (Math.max(1, draft.consume) * COL_GAP + COL_GAP) / 2;
  // 옆 코까지 보이게 넓힌다 (너무 작아지지 않게 1.5배까지)
  const LIM = Math.max(15, sideX / K);
  const halfH = Math.min(VIEW * K * 1.5, Math.max(VIEW * K, (sideX + 8) / VIEW_RATIO));
  const gridW = (halfH * 2) / K;
  const history = useRef<CustomSymbol[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  // 조각 그림의 실제 테두리를 재서 선택 상자 · 맞춤에 쓴다
  const measured = useRef(new Map<string, LocalBox>());
  const [, setMeasuredVersion] = useState(0);
  const boxFor: BoxOf = (p) => measured.current.get(boxKey(p, K)) ?? roughBox(p);
  useLayoutEffect(() => {
    let added = false;
    svgRef.current?.querySelectorAll<SVGGElement>('[data-piece]').forEach((el) => {
      const part = draft.parts[Number(el.dataset.piece)];
      const glyph = el.firstElementChild as SVGGraphicsElement | null;
      if (!part || !glyph || measured.current.has(boxKey(part, K))) return;
      const bb = glyph.getBBox();
      if (!bb.width && !bb.height) return;
      // getBBox 는 선 가운데까지만 잰다 → 선 굵기 절반을 더해 눈에 보이는 테두리로
      measured.current.set(boxKey(part, K), { x: (bb.x - STROKE_HALF) / K, y: (bb.y - STROKE_HALF) / K, w: (bb.width + STROKE_HALF * 2) / K, h: (bb.height + STROKE_HALF * 2) / K });
      added = true;
    });
    if (added) setMeasuredVersion((v) => v + 1);
  });
  const drag = useRef<{ i: number; x0: number; y0: number; px: number; py: number; moved: boolean } | null>(null);

  /** 바꾸기 (되돌리기 기록을 남긴다) */
  const change = (fn: (d: CustomSymbol) => CustomSymbol) => {
    setDraft((d) => {
      history.current = [...history.current.slice(-49), d];
      return fn(d);
    });
  };
  const setParts = (fn: (ps: CustomPart[]) => CustomPart[]) => change((d) => ({ ...d, parts: fn(d.parts) }));
  const patchSel = (p: Partial<CustomPart> | ((c: CustomPart) => Partial<CustomPart>)) => {
    if (sel === null) return;
    setParts((ps) => ps.map((c, i) => (i === sel ? { ...c, ...(typeof p === 'function' ? p(c) : p) } : c)));
  };
  /** 기호가 차지할 코 자리에 꼭 맞춘다 — 양옆 1.5 씩 남겨 옆 코와 붙지 않게 */
  const lastFit = useRef<{ from: CustomPart[]; out: CustomPart[] } | null>(null);
  const fitCell = (lean: boolean) => {
    const points = draft.parts.map((_, i) => {
      const g = svgRef.current?.querySelector<SVGGElement>(`[data-piece="${i}"] > g`);
      const inv = g?.getScreenCTM()?.inverse();
      if (!g || !inv) return [];
      return [...g.querySelectorAll<SVGGeometryElement>('line,path,circle,ellipse,polyline')].flatMap((el) => {
        const m = inv.multiply(el.getScreenCTM() ?? new DOMMatrix());
        const len = el.getTotalLength();
        return Array.from({ length: 41 }, (_v, n) => {
          const q = new DOMPoint(...(({ x, y }) => [x, y] as const)(el.getPointAtLength((len * n) / 40))).matrixTransform(m);
          return { x: q.x / K, y: q.y / K };
        });
      });
    });
    if (points.some((q) => !q.length)) return;
    // 이어서 다시 누르면 맞추기 전 모양에서 다시 맞춘다 (A 다음 B 를 눌러도 줄어든 채 쌓이지 않게)
    const from = lastFit.current?.out === draft.parts ? lastFit.current.from : draft.parts;
    const index = new Map(draft.parts.map((p, i) => [boxKey(p, K), i]));
    const out = autoFit(from, (p) => points[index.get(boxKey(p, K)) ?? 0], (Math.max(1, draft.consume) * COL_GAP - 3) / K, base, STROKE_HALF / K, lean, 5 / K);
    if (!out) return void toast.error(t('autoFitNarrow', { n: Math.max(1, draft.consume) }));
    lastFit.current = { from, out };
    setParts(() => out);
  };
  const undo = () => {
    const prev = history.current.pop();
    if (prev) {
      setDraft(prev);
      setSel((s) => (s !== null && s < prev.parts.length ? s : prev.parts.length ? 0 : null));
    }
  };

  const addPiece = (sym: BuiltinId) => {
    if (draft.parts.length >= CUSTOM_PARTS_MAX) return;
    const next = arrangeParts([...draft.parts, newPart(sym)], arrange);
    change((d) => ({ ...d, parts: next }));
    setSel(next.length - 1);
    setPicking(false);
  };
  const removePiece = (i: number) => {
    setParts((ps) => ps.filter((_, j) => j !== i));
    setSel((s) => (s === null ? null : s === i ? null : s > i ? s - 1 : s));
  };
  const reorder = (dir: 1 | -1) => {
    if (sel === null) return;
    const j = sel + dir;
    if (j < 0 || j >= draft.parts.length) return;
    setParts((ps) => {
      const n = [...ps];
      [n[sel], n[j]] = [n[j], n[sel]];
      return n;
    });
    setSel(j);
  };
  const move = (dx: number, dy: number) => patchSel((c) => ({ x: snap(Math.max(-LIM, Math.min(LIM, c.x + dx))), y: snap(Math.max(-LIM, Math.min(LIM, c.y + dy))) }));

  // 방향키 · Delete · 되돌리기 (글 칸에 커서가 있을 때는 글 편집)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
        return;
      }
      if (sel === null || draft.kind !== 'parts') return;
      const step = e.shiftKey ? 2 : 0.5;
      const k: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (k[e.key]) {
        e.preventDefault();
        move(...k[e.key]);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removePiece(sel);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /** 화면 좌표 → 기호 좌표 */
  const toLocal = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return { x: 0, y: 0 };
    const pt = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: pt.x / K, y: pt.y / K };
  };
  const onPieceDown = (e: ReactPointerEvent, i: number) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    setSel(i);
    const p = toLocal(e.clientX, e.clientY);
    drag.current = { i, x0: draft.parts[i].x, y0: draft.parts[i].y, px: p.x, py: p.y, moved: false };
  };
  const onPieceMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toLocal(e.clientX, e.clientY);
    const g = snapGuides(
      draft.parts[d.i],
      snap(Math.max(-LIM, Math.min(LIM, d.x0 + p.x - d.px))), snap(Math.max(-LIM, Math.min(LIM, d.y0 + p.y - d.py))),
      boxFor,
      1,
      base,
    );
    const { x, y } = g;
    if (!d.moved) {
      if (x === draft.parts[d.i].x && y === draft.parts[d.i].y) return;
      history.current = [...history.current.slice(-49), draft];
      d.moved = true;
    }
    setDraft((cur) => ({ ...cur, parts: cur.parts.map((c, j) => (j === d.i ? { ...c, x, y } : c)) }));
  };
  const onPieceUp = () => {
    drag.current = null;
  };

  // 이름 겹침
  const shortTaken = useMemo(() => nameConflict(draft.short, draft.id, library), [draft.short, draft.id, library]);
  const nameTaken = useMemo(() => nameConflict(draft.name, draft.id, library), [draft.name, draft.id, library]);

  // 분류 목록: 내 기호 · 직접 만든 분류 · 앱 분류 · 새 분류
  const cats = useMemo(() => {
    const set = new Set<string>();
    for (const s of library) {
      const c = categoryName(s.group);
      if (c) set.add(c);
    }
    const mine = categoryName(draft.group);
    if (mine) set.add(mine);
    return [...set];
  }, [library, draft.group]);
  const groupValue = newCat !== null ? NEW_CAT : draft.group === MINE_GROUP ? MINE : draft.group;

  const shapeReady = draft.kind === 'letter' ? !!draft.letter?.trim() : draft.parts.length > 0;
  const ready = !!draft.name.trim() && !!draft.short.trim() && shapeReady && !shortTaken && !nameTaken && (newCat === null || !!newCat.trim());

  const submit = async () => {
    if (!draft.name.trim() || !draft.short.trim()) return toast.error(t('needName'));
    if (!shapeReady) return toast.error(t('needPiece'));
    if (!ready) return;
    const out: CustomSymbol = {
      ...draft,
      name: draft.name.trim(),
      short: draft.short.trim(),
      group: newCat !== null ? `${CAT_PREFIX}${newCat.trim()}` : draft.group,
      letter: draft.kind === 'letter' ? draft.letter?.trim() : undefined,
      desc: draft.desc?.trim() || undefined,
      parts: draft.kind === 'parts' ? draft.parts : [],
    };
    setBusy(true);
    try {
      await onSave(out);
      toast.success(t('saved', { name: out.name }));
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const selPart = sel !== null ? draft.parts[sel] : null;
  // 고른 조각이 가운데 · 바닥에 맞아 있으면 그 선을 진하게 (끌 때도, 맞춤 버튼 뒤에도)
  const selExt = selPart && draft.kind === 'parts' ? extentOf(selPart, boxFor) : null;
  const guide = selExt ? { gx: Math.abs((selExt.minX + selExt.maxX) / 2) < 0.15, gy: Math.abs(selExt.maxY - base) < 0.15 } : null;
  const legendText = draft.kind === 'letter' && draft.desc ? `${draft.name || '…'} · ${draft.desc}` : t('legendCounts', { name: draft.name || '…', a: draft.consume, b: draft.produce });

  return (
    <Dialog open onClose={onClose} title={editing ? t('editTitle') : t('createTitle')} wide fullOnMobile>
      <div className={styles.wrap}>
        <p className={styles.lead}>{draft.kind === 'parts' && draft.parts.length ? t('adjustLead') : t('lead')}</p>
        <div className={styles.body}>
          <div className={styles.left}>
            <svg
              ref={svgRef}
              className={styles.big}
              viewBox={`${-halfH} ${-halfH} ${halfH * 2} ${halfH * 2}`}
              onPointerDown={() => setSel(null)}
              onPointerMove={onPieceMove}
              onPointerUp={onPieceUp}
              role="img"
              aria-label={draft.name}
            >
              <defs>
                <pattern id="csGrid" width="2" height="2" patternUnits="userSpaceOnUse" x={-VIEW} y={-VIEW}>
                  <path d="M2,0 L0,0 0,2" fill="none" className={styles.gridLine} strokeWidth={0.08} />
                </pattern>
              </defs>
              <g transform={`scale(${K})`}>
              <rect x={-gridW} y={-gridW / 2} width={gridW * 2} height={gridW} fill="url(#csGrid)" />
              {/* 가운데 · 바닥 선은 늘 흐리게, 붙었을 때만 진하게 */}
              {draft.kind === 'parts' && (
                <>
                  <line x1={0} y1={-gridW / 2} x2={0} y2={gridW / 2} className={styles.guide} data-on={guide?.gx || undefined} vectorEffect="non-scaling-stroke" />
                  <line x1={-gridW} y1={base} x2={gridW} y2={base} className={styles.guide} data-on={guide?.gy || undefined} vectorEffect="non-scaling-stroke" />
                </>
              )}
              </g>
              {/* 도식에 놓였을 때 양옆에 오는 앱 한길긴뜨기 — 견주기용이라 옅게, 누를 수 없다 */}
              <g className={styles.side} aria-hidden>
                <g transform={`translate(${-sideX} 0)`}><StitchGlyph sym="dc" h={18 * K} /></g>
                <g transform={`translate(${sideX} 0)`}><StitchGlyph sym="dc" h={18 * K} /></g>
              </g>
              {draft.kind === 'letter' ? (
                <CustomGlyph symbol={draft} h={18 * K} />
              ) : (
                draft.parts.map((p, i) => (
                  <g key={i} className={styles.piece} data-piece={i} data-sel={i === sel || undefined} onPointerDown={(e) => onPieceDown(e, i)}>
                    <CustomPartGlyph part={p} color={i === sel ? 'var(--accent)' : 'currentColor'} k={K} />
                    {(() => {
                      const b = boxFor(p);
                      return (
                        <rect
                          x={b.x - PAD}
                          y={b.y - PAD}
                          width={b.w + PAD * 2}
                          height={b.h + PAD * 2}
                          transform={`scale(${K}) translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${p.scale * (p.flip ? -1 : 1)} ${p.scale})`}
                          className={i === sel ? styles.selBox : styles.hitBox}
                          vectorEffect="non-scaling-stroke"
                        />
                      );
                    })()}
                  </g>
                ))
              )}

              <g transform={`scale(${K})`}>
              {guide?.gx && <text x={0.5} y={-gridW / 2 + 1.8} className={styles.guideText}>{t('guideCenter')}</text>}
              {guide?.gy && <text x={2.5 - (halfH * 1.3) / K} y={base + 2} className={styles.guideText}>{t('guideBase')}</text>}
              </g>
            </svg>
            {draft.kind === 'parts' && (
              <div className={styles.tool}>
                {selPart ? (
                  <>
                    <div className={styles.toolRow}>
                      <span className={styles.k}>{t('selected')}</span>
                      <b>{STITCHES[selPart.sym].short}</b>
                      <span className={styles.tip}>{t('deleteKey')}</span>
                    </div>
                    <div className={styles.toolRow}>
                      <span className={styles.k}>{t('move')}</span>
                      <Button type="button" variant="outline" size="icon-sm" aria-label={t('left')} onClick={() => move(-0.5, 0)}><ArrowLeft /></Button>
                      <Button type="button" variant="outline" size="icon-sm" aria-label={t('up')} onClick={() => move(0, -0.5)}><ArrowUp /></Button>
                      <Button type="button" variant="outline" size="icon-sm" aria-label={t('down')} onClick={() => move(0, 0.5)}><ArrowDown /></Button>
                      <Button type="button" variant="outline" size="icon-sm" aria-label={t('right')} onClick={() => move(0.5, 0)}><ArrowRight /></Button>
                      <span className={styles.tip}>{t('shiftBig')}</span>
                    </div>
                    <div className={styles.toolRow}>
                      <span className={styles.k}>{t('align')}</span>
                      <Button type="button" variant="outline" size="sm" className={styles.alignBtn} onClick={() => patchSel((c) => alignPart(c, 'x', boxFor))}>↔ {t('alignX')}</Button>
                      <Button type="button" variant="outline" size="sm" className={styles.alignBtn} onClick={() => patchSel((c) => alignPart(c, 'y', boxFor))}>↕ {t('alignY')}</Button>
                      <Button type="button" variant="outline" size="sm" className={styles.alignBtn} onClick={() => patchSel((c) => alignPart(c, 'base', boxFor, base))}>⊥ {t('alignBase')}</Button>
                    </div>
                    <div className={styles.toolRow}>
                      <span className={styles.k}>{t('size')}</span>
                      <Stepper value={Math.round(selPart.scale * 10)} min={3} max={25} onStep={(v) => patchSel({ scale: v / 10 })} decLabel={t('smaller')} incLabel={t('bigger')}>
                        <b className={styles.num}>{Math.round(selPart.scale * 100)}%</b>
                      </Stepper>
                    </div>
                    <div className={styles.toolRow}>
                      <span className={styles.k}>{t('tilt')}</span>
                      <Stepper value={selPart.rot / 15} min={-12} max={12} onStep={(v) => patchSel({ rot: v * 15 })} decLabel={t('tiltLess')} incLabel={t('tiltMore')}>
                        <b className={styles.num}>{selPart.rot}°</b>
                      </Stepper>
                    </div>
                    <div className={styles.toolRow}>
                      <Button type="button" variant="outline" size="sm" onClick={() => patchSel((c) => ({ flip: !c.flip }))}>
                        <FlipHorizontal2 /> {t('flip')}
                      </Button>
                      <Button type="button" variant="outline" size="sm" disabled={sel === draft.parts.length - 1} onClick={() => reorder(1)}>{t('front')}</Button>
                      <Button type="button" variant="outline" size="sm" disabled={sel === 0} onClick={() => reorder(-1)}>{t('back')}</Button>
                      <Button type="button" variant="outline" size="sm" className={styles.push} onClick={() => change((d) => ({ ...d, parts: arrangeParts(d.parts.map((p) => ({ ...p, scale: 1, rot: 0, flip: false })), arrange) }))}>
                        {t('resetPlace')}
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className={styles.tip}>{t('noSelection')}</p>
                )}
              </div>
            )}
            <div className={styles.small}>
              {draft.kind === 'parts' && draft.parts.length > 0 && (
                <>
                  {/* 시험용: 두 방식을 견줘 보고 하나만 남긴다 */}
                  <Button type="button" size="sm" className={styles.push} onClick={() => fitCell(false)}>{t('autoFitA')}</Button>
                  <Button type="button" size="sm" onClick={() => fitCell(true)}>{t('autoFitB')}</Button>
                </>
              )}
              {draft.kind === 'parts' && draft.parts.length > 0 && (
                <Button type="button" variant="outline" size="sm" onClick={() => change((d) => ({ ...d, parts: centerParts(d.parts, boxFor) }))}>
                  ↔ {t('centerAll')}
                </Button>
              )}
            </div>
          </div>

          <div className={styles.right}>
            <div>
              <label className={styles.label}>{t('kind')}</label>
              <Segmented
                label={t('kind')}
                value={draft.kind}
                onChange={(k) => change((d) => ({ ...d, kind: k }))}
                options={[{ value: 'parts', label: t('kindParts') }, { value: 'letter', label: t('kindLetter') }]}
              />
            </div>

            {draft.kind === 'parts' ? (
              <>
                <div>
                  <label className={styles.label}>{t('pieces')}</label>
                  <div className={styles.chips}>
                    {draft.parts.map((p, i) => (
                      <span key={i} className={styles.chip} data-sel={i === sel || undefined} onClick={() => setSel(i)}>
                        <svg width="22" height="22" viewBox="-15 -15 30 30"><StitchGlyph sym={p.sym} h={glyphHeight(p.sym)} /></svg>
                        {STITCHES[p.sym].short}
                        {p.sym === 'ch' && (
                          <span className={styles.count} onClick={(e) => e.stopPropagation()}>
                            <button type="button" aria-label={t('chainLess')} disabled={(p.n ?? 1) <= 1} onClick={() => setParts((ps) => ps.map((c, j) => (j === i ? { ...c, n: (c.n ?? 1) - 1 } : c)))}>−</button>
                            {p.n ?? 1}
                            <button type="button" aria-label={t('chainMore')} disabled={(p.n ?? 1) >= 9} onClick={() => setParts((ps) => ps.map((c, j) => (j === i ? { ...c, n: (c.n ?? 1) + 1 } : c)))}>+</button>
                          </span>
                        )}
                        <button
                          type="button"
                          className={styles.x}
                          aria-label={t('removePiece', { name: STITCHES[p.sym].short })}
                          onClick={(e) => {
                            e.stopPropagation();
                            removePiece(i);
                          }}
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                    {draft.parts.length < CUSTOM_PARTS_MAX && (
                      <button type="button" className={styles.add} aria-expanded={picking} onClick={() => setPicking((v) => !v)}>
                        + {t('addPiece')}
                      </button>
                    )}
                  </div>
                  {picking && (
                    <div className={styles.picker} aria-label={t('pickPiece')}>
                      {ALL_SYMS.map((s) => (
                        <button key={s} type="button" data-tip={STITCHES[s].name} onClick={() => addPiece(s)}>
                          <svg width="24" height="24" viewBox="-15 -15 30 30"><StitchGlyph sym={s} h={glyphHeight(s)} /></svg>
                          <span>{STITCHES[s].short}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className={styles.label}>{t('arrange')}</label>
                  <Segmented
                    label={t('arrange')}
                    value={arrange}
                    onChange={(a) => {
                      setArrange(a);
                      change((d) => ({ ...d, parts: arrangeParts(d.parts, a) }));
                    }}
                    options={[{ value: 'side', label: t('side') }, { value: 'overlap', label: t('overlap') }, { value: 'stack', label: t('stack') }]}
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className={styles.label} htmlFor="cs-letter">{t('letter')}</label>
                  <input id="cs-letter" className={styles.input} style={{ width: 90 }} maxLength={CUSTOM_LETTER_MAX} value={draft.letter ?? ''} onChange={(e) => setDraft((d) => ({ ...d, letter: e.target.value }))} />
                  <p className={styles.hint}>{t('letterHint')}</p>
                </div>
                <div>
                  <label className={styles.label} htmlFor="cs-desc">{t('desc')}</label>
                  <input id="cs-desc" className={styles.input} maxLength={CUSTOM_DESC_MAX} value={draft.desc ?? ''} onChange={(e) => setDraft((d) => ({ ...d, desc: e.target.value }))} />
                </div>
              </>
            )}

            <div className={styles.pair}>
              <div className={styles.grow}>
                <label className={styles.label} htmlFor="cs-name">{t('name')}</label>
                <input id="cs-name" className={styles.input} data-bad={!!nameTaken || undefined} maxLength={CUSTOM_NAME_MAX} value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
                {nameTaken && <p className={styles.warn}>{t('nameTaken', { name: nameTaken })}</p>}
              </div>
              <div>
                <label className={styles.label} htmlFor="cs-short">{t('short')}</label>
                <input id="cs-short" className={styles.input} data-bad={!!shortTaken || undefined} maxLength={CUSTOM_SHORT_MAX} value={draft.short} onChange={(e) => setDraft((d) => ({ ...d, short: e.target.value }))} />
                {shortTaken && <p className={styles.warn}>{t('nameTaken', { name: shortTaken })}</p>}
              </div>
            </div>

            <div>
              <label className={styles.label}>{t('group')}</label>
              <Select
                value={groupValue}
                onValueChange={(v) => {
                  if (v === NEW_CAT) return setNewCat('');
                  setNewCat(null);
                  setDraft((d) => ({ ...d, group: v === MINE ? MINE_GROUP : v }));
                }}
              >
                <SelectTrigger size="sm" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={MINE}>
                    {t('groupMine')} <small className={styles.muted}>{t('groupMineHint')}</small>
                  </SelectItem>
                  {cats.length > 0 && <SelectSeparator />}
                  {cats.map((c) => (
                    <SelectItem key={c} value={`${CAT_PREFIX}${c}`}>★ {c}</SelectItem>
                  ))}
                  <SelectSeparator />
                  {STITCH_GROUPS.map((g) => (
                    <SelectItem key={g.id} value={g.id}>{g.title}</SelectItem>
                  ))}
                  <SelectSeparator />
                  <SelectItem value={NEW_CAT} className={styles.newCat}>{t('groupNew')}</SelectItem>
                </SelectContent>
              </Select>
              {newCat !== null && (
                <input className={styles.input} style={{ marginTop: 6 }} autoFocus maxLength={20} placeholder={t('groupNewName')} value={newCat} onChange={(e) => setNewCat(e.target.value)} />
              )}
            </div>

            <div>
              <label className={styles.label}>{t('counts')}</label>
              <div className={styles.counts}>
                {t('below')}
                <Stepper value={draft.consume} min={0} max={9} onStep={(v) => setDraft((d) => ({ ...d, consume: v }))} decLabel={t('less')} incLabel={t('more')}>
                  <b className={styles.num}>{draft.consume}</b>
                </Stepper>
                {t('takes')}
                <Stepper value={draft.produce} min={0} max={9} onStep={(v) => setDraft((d) => ({ ...d, produce: v }))} decLabel={t('less')} incLabel={t('more')}>
                  <b className={styles.num}>{draft.produce}</b>
                </Stepper>
                {t('makes')}
              </div>
              <div className={styles.counts} style={{ marginTop: 6 }}>
                {t('height')}
                <Stepper value={draft.height} min={0} max={4} onStep={(v) => setDraft((d) => ({ ...d, height: v }))} decLabel={t('less')} incLabel={t('more')}>
                  <b className={styles.num}>{draft.height}</b>
                </Stepper>
              </div>
              <label className={styles.check}>
                <Checkbox checked={!!draft.standing} onCheckedChange={(v) => setDraft((d) => ({ ...d, standing: v === true || undefined }))} />
                {t('standing')}
              </label>
              <p className={styles.hint}>{t('standingHint')}</p>
            </div>
          </div>
        </div>

        {editing && usedIn > 0 ? (
          <p className={styles.used}>{t('usedIn', { n: usedIn })}</p>
        ) : (
          <p className={styles.legend}>
            <b>{t('legend')}</b>
            <svg width="18" height="18" viewBox="-15 -15 30 30"><CustomGlyph symbol={draft} h={18} /></svg>
            {legendText}
          </p>
        )}

        <div className={styles.foot}>
          <Button type="button" variant="outline" onClick={onClose}>{t('cancel')}</Button>
          <Button type="button" disabled={busy || !ready} onClick={submit}>{editing ? t('save') : t('create')}</Button>
        </div>
      </div>
    </Dialog>
  );
}

