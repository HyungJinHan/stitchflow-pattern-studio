'use client';

import { forwardRef, useEffect, useRef, useState } from 'react';
import { fromAtX, nearestStop, seamXAt, type ChartLayout } from '@/lib/crochet/layout';
import { STITCHES } from '@/lib/crochet/stitches';
import type { Move, MoveKey, MoveMode } from '@/lib/crochet/moves';
import type { StitchId } from '@/lib/crochet/types';
import { StitchGlyph } from './StitchGlyph';
import { MoveOverlay, useMoveDrag } from './moveDrag';
import { knitState } from '@/lib/knit';
import styles from './ChartCanvas.module.css';
import { useTranslations } from 'next-intl';

/** range: 범위 줄을 한 단으로 접어 그린 단 — 고치면 범위 전체에 */
export type ChartAction =
  | { type: 'drop'; r: number; s: number; sym: StitchId; range?: boolean }
  | { type: 'click'; r: number; s: number; range?: boolean }
  | { type: 'insert'; r: number; after: number; sym: StitchId; range?: boolean }
  | { type: 'delete'; r: number; s: number; range?: boolean }
  /** 칠하기 모드 — 여러 코를 한 번에 칠하거나(erase=false) 지운다 (끌어서 칠하기 · 단 번호 누르기) */
  | { type: 'paint'; keys: string[]; erase: boolean; what?: string }
  | { type: 'addRound'; sym: StitchId }
  /** 둘레뜨기(펼친 그림): 그 단(원문 줄)의 시작 자리를 옮긴다. from=null 이면 시작 줄의 기본 자리로 */
  | { type: 'seam'; line: number; number: string; from: number | null }
  /** 둘레뜨기: 빼뜨기로 옮긴 단의 기둥을 끌어 «빼뜨기 N코로 이동» 의 N 을 바꾸기 (0 이면 지움) */
  | { type: 'seamMove'; line: number; number: string; by: number }
  /** 위치 옮기기 모드: 한 단에서 끌거나 돌린 만큼 (글은 그대로, 그림의 자리만) */
  | { type: 'move'; r: number; deltas: Record<MoveKey, Move> }
  /** 둘레뜨기 가운데 생략의 물결을 눌러 「모두 그리기」로 펼치기 */
  | { type: 'unfold' };

/** 위치 옮기기에서 고른 것 (단 순번 · 코 순서나 기둥 't' · 빼뜨기 'p' · 단 번호 'n') */
export interface MoveTarget {
  r: number;
  key: MoveKey;
}

export interface MoveTool {
  mode: MoveMode;
  /** 「옆 코도 같이」에서 양옆으로 따라오는 코 수 */
  width: number;
  /** 처음 코와 끝 코가 이어진 단인가 (원형 · 타원 · 사각의 빼뜨기 마무리) */
  closed: boolean;
  selected: MoveTarget | null;
  onSelect: (t: MoveTarget | null) => void;
}

export const DRAG_MIME = 'application/x-stitchflow-symbol';

interface Props {
  layout: ChartLayout;
  colors: Record<string, string>;
  interactive?: boolean;
  /** 팔레트에서 고른 도구 (터치 기기용 탭-적용) */
  tool?: StitchId | null;
  zoom?: number;
  onAction?: (a: ChartAction) => void;
  /** 단 마무리 빼뜨기(●) 표시 (기본 켜짐) */
  showSlip?: boolean;
  /** 강조할 단 (서술형 도안에서 커서가 있는 단) */
  highlight?: number | null;
  /** 뜨는 중 모드: 지금 단 (parsed.rounds 순서). 지금 단은 파랗게, 다 뜬 단은 옅게, 남은 단은 아주 옅게 */
  knit?: number | null;
  /** 칠하기 모드의 색 (실 색상 켬 · 기호 안 고름) — 코를 누르거나 끌면 색만, 단 번호를 누르면 그 단 전체 */
  paint?: string | null;
  /** 위치 옮기기 모드 — 켜져 있으면 코를 눌러도 기호가 바뀌지 않고 자리만 옮긴다 */
  move?: MoveTool | null;
}

function readDrag(e: React.DragEvent): StitchId | null {
  const v = e.dataTransfer.getData(DRAG_MIME) || e.dataTransfer.getData('text/plain');
  return v && v in STITCHES ? (v as StitchId) : null;
}

/** 기호 도안 SVG. interactive=false 면 인쇄/미리보기용 정적 렌더. */
export const ChartCanvas = forwardRef<SVGSVGElement, Props>(function ChartCanvas(
  { layout, colors, interactive = true, tool = null, zoom = 1, onAction, showSlip = true, highlight = null, paint = null, knit = null, move = null },
  ref,
) {
  const t = useTranslations('chart');
  const [over, setOver] = useState<string | null>(null);
  const painting = !!paint && !tool && interactive;
  // 끌어서 칠하기 — 누르는 동안 지나간 코를 모았다가 손을 떼면 한 번에 (되돌리기도 한 번)
  const [stroke, setStroke] = useState<{ keys: string[]; erase: boolean } | null>(null);
  const strokeRef = useRef(stroke);
  strokeRef.current = stroke;
  useEffect(() => {
    if (!stroke) return;
    const end = () => {
      const st = strokeRef.current;
      setStroke(null);
      if (st && st.keys.length) onAction?.({ type: 'paint', keys: st.keys, erase: st.erase });
    };
    window.addEventListener('pointerup', end);
    return () => window.removeEventListener('pointerup', end);
    // 누르기 시작할 때 한 번만 건다
  }, [stroke !== null]);
  const colorOf = (key: string) => {
    if (stroke?.keys.includes(key)) return stroke.erase ? undefined : (paint ?? undefined);
    return colors[key];
  };
  /** Shift+클릭 범위의 시작 코 — 마지막으로 그냥 누른 코 */
  const anchorRef = useRef<string | null>(null);
  /** 키를 누른 채 클릭: Alt(⌥) = 같은 기호 모두 · Shift = 마지막으로 누른 코부터 여기까지. 처리했으면 true */
  const paintWithKeys = (e: React.PointerEvent, r: number, s: number): boolean => {
    if (!paint || (!e.altKey && !e.shiftKey)) return false;
    const all = layout.rounds.flatMap((rd) => rd.stitches);
    const st = all.find((x) => x.r === r && x.s === s);
    if (!st) return false;
    const keyOf = (x: { r: number; s: number }) => `${x.r}-${x.s}`;
    let keys: string[];
    let what: string;
    if (e.altKey) {
      keys = all.filter((x) => x.sym === st.sym).map(keyOf);
      what = t('allOf', { name: STITCHES[st.sym].name });
    } else {
      const from = all.findIndex((x) => keyOf(x) === anchorRef.current);
      if (from < 0) return false; // 시작 코가 없으면 그냥 한 코 칠하기
      const to = all.indexOf(st);
      keys = all.slice(Math.min(from, to), Math.max(from, to) + 1).map(keyOf);
      what = '';
    }
    const erase = keys.every((k) => colors[k] === paint);
    onAction?.({ type: 'paint', keys, erase, ...(what ? { what } : {}) });
    return true;
  };
  const paintRound = (r: number) => {
    const round = layout.rounds.find((x) => x.r === r);
    if (!round || !paint) return;
    const keys = round.stitches.map((st) => `${st.r}-${st.s}`);
    const erase = keys.every((k) => colors[k] === paint);
    onAction?.({ type: 'paint', keys, erase, what: t('roundWhat', { n: round.number }) });
  };
  // 둘레뜨기: 기둥(이음선)을 끌어 그 단의 시작 자리를 옮긴다 — 놓을 때 한 번만 글을 고친다
  const around = layout.around;
  const canSeam = interactive && !!around && !!onAction && !tool && !painting && !move;
  const [seamDrag, setSeamDrag] = useState<{ line: number; number: string; from: number; now: number; prev?: number; stops?: number[] } | null>(null);
  const seamRef = useRef(seamDrag);
  seamRef.current = seamDrag;
  const seamTo = (line: number, number: string, from: number, prev?: number) => {
    if (!around) return;
    // 빼뜨기로 옮긴 단: 이전 단 시작 자리에서 ← 로 몇 코인지를 «빼뜨기 N코로 이동» 에 적는다
    if (prev != null) onAction?.({ type: 'seamMove', line, number, by: (((from - prev) % around.base) + around.base) % around.base });
    else onAction?.({ type: 'seam', line, number, from: from === around.from ? null : from });
  };
  useEffect(() => {
    if (!seamDrag) return;
    const end = () => {
      const d = seamRef.current;
      setSeamDrag(null);
      if (d && d.now !== d.from) seamTo(d.line, d.number, d.now, d.prev);
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    // 누르기 시작할 때 한 번만 건다
  }, [seamDrag !== null]);
  const onSeamMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = seamRef.current;
    if (!d || !around) return;
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    // 이전 단 코 사이에 떨어지는 자리로만 (늘리기 · 줄이기 뒤에는 칸 경계가 코 한가운데일 수 있다)
    const now = nearestStop(fromAtX(pt.x, around), d.stops, around.base);
    if (now !== d.now) setSeamDrag({ ...d, now });
  };
  const seamGhostX = (from: number) => (around ? seamXAt(from, around) : null);
  /** 오른쪽 끝(1코째) 미리 보기 선: 한 바퀴 오른쪽 끝 바깥 */
  const seamEdgeX = around ? (around.edges && !Number.isNaN(around.edges[0]) ? around.edges[0] : around.width) + 10 : 0;
  const moving = interactive && !!move;
  const dragger = useMoveDrag(layout, moving ? move : null, onAction);
  const { drag, shift } = dragger;
  /** 이 단 · 이것이 지금 끄는 것과 함께 움직이는 만큼을 더한 자리 */
  const place = (r: number, key: MoveKey, c: { x: number; y: number; rot?: number }) => {
    const [dx, dy, dr] = shift(r, key);
    return `translate(${(c.x + dx).toFixed(2)},${(c.y + dy).toFixed(2)}) rotate(${((c.rot ?? 0) + dr).toFixed(1)})`;
  };
  const grab = (r: number, key: MoveKey, c: { x: number; y: number }) => (moving ? { onPointerDown: (e: React.PointerEvent<SVGElement>) => dragger.start(e, r, key, c) } : {});
  const canUnfold = interactive && !!onAction && !tool && !painting && !move;
  const [vx, vy, vw, vh] = layout.viewBox;
  // 강조할 단 — 접어 그린 범위 단이면 그 범위 안의 단도 같은 단으로
  const focused = highlight == null ? null : layout.rounds.find((rd) => rd.r <= highlight && highlight <= (rd.last?.r ?? rd.r));
  const dropProps = (key: string, onDrop: (sym: StitchId) => void) =>
    interactive
      ? {
          onDragOver: (e: React.DragEvent) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            if (over !== key) setOver(key);
          },
          onDragLeave: () => setOver((k) => (k === key ? null : k)),
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            setOver(null);
            const sym = readDrag(e);
            if (sym) onDrop(sym);
          },
        }
      : {};

  return (
    <svg
      ref={ref}
      className={`${styles.svg} ${interactive ? styles.interactive : ''} ${tool ? styles.toolMode : ''} ${painting ? styles.paintMode : ''} ${knit != null ? styles.knitting : ''} ${moving ? styles.moveMode : ''}`}
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      width={vw * zoom}
      height={vh * zoom}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={t('label')}
      onPointerMove={seamDrag ? onSeamMove : undefined}
      onPointerDown={moving ? (e) => e.target === e.currentTarget && move?.onSelect(null) : undefined}
    >
      <g className={styles.guides}>
        {layout.rounds.map((r) => (
          <path key={`g${r.r}`} d={r.guide} />
        ))}
      </g>

      {layout.seam && (
        <polyline className={styles.seam} points={layout.seam.points} />
      )}

      {/* 둘레뜨기 가운데 생략: 모든 단에서 똑같은 가운데를 물결 상자 하나로 접는다 (누르면 모두 그리기) */}
      {layout.fold?.gaps.map((g, i) => (
        <g
          key={`fold${i}`}
          className={`${styles.fold} ${canUnfold ? styles.foldOpen : ''}`}
          {...(canUnfold
            ? {
                role: 'button',
                tabIndex: 0,
                'aria-label': t('foldOpen', { n: g.count }),
                'data-tip': t('foldOpen', { n: g.count }),
                onClick: () => onAction?.({ type: 'unfold' }),
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onAction?.({ type: 'unfold' });
                  }
                },
              }
            : {})}
        >
          {layout.fold!.bands.map((b, j) => {
            const y0 = Math.min(b.y0, b.y1) + 1.5;
            const h = Math.abs(b.y1 - b.y0) - 3;
            const wave = (x: number) => `M${x},${y0 + 2} q-3,${h / 4} 0,${h / 2 - 2} t0,${h / 2 - 2}`;
            return (
              <g key={j}>
                <rect x={g.x + 2} y={y0} width={g.w - 4} height={h} rx={4} />
                <path d={`${wave(g.x + 8)} ${wave(g.x + 12)} ${wave(g.x + g.w - 12)} ${wave(g.x + g.w - 8)}`} />
                <text x={g.x + g.w / 2} y={y0 + h / 2 + 3.5}>
                  {t('foldCount', { n: g.count })}
                </text>
              </g>
            );
          })}
        </g>
      ))}

      {layout.magicRing && (
        <circle className={styles.magicRing} cx={layout.magicRing.x} cy={layout.magicRing.y} r={layout.magicRing.r} />
      )}

      {layout.legs?.map((leg, i) => (
        <g key={`leg${i}`} className={styles.leg}>
          <circle cx={leg.x} cy={leg.y} r={leg.r} />
          <text x={leg.x} y={leg.y + 4} textAnchor="middle">
            {leg.label}
          </text>
        </g>
      ))}

      <g className={styles.chain}>
        {layout.foundation.map((c, i) => (
          <g key={`f${i}`} transform={`translate(${c.x},${c.y}) rotate(${c.rot})`}>
            <StitchGlyph sym="ch" />
          </g>
        ))}
      </g>

      {/* 서술형 도안에서 커서가 있는 단 — 코 뒤에 옅은 바탕 */}
      {focused && (
        <g className={styles.focus} aria-hidden>
          {focused.stitches.map((st) => (
            <circle key={st.s} cx={st.x.toFixed(2)} cy={st.y.toFixed(2)} r={Math.max(7, st.h / 2 + 3)} />
          ))}
        </g>
      )}

      {layout.rounds.map((round) => {
        const range = round.last ? true : undefined;
        const num = round.last ? `${round.number}~${round.last.number}` : `${round.number}`;
        const ks = knit == null ? null : knitState(round.r, round.last?.r ?? round.r, knit);
        return (
        <g key={`r${round.r}`} className={ks ? styles[`knit_${ks}`] : undefined} data-knit={ks ?? undefined}>
          {/* 단 앞 빼뜨기로 자리 옮기기: 이전 단 코 머리의 빼뜨기(●) */}
          {round.moves?.map((c, i) => (
            <g key={`mv${i}`} transform={place(round.r, 't', { x: c.x, y: c.y })} className={styles.move}>
              <StitchGlyph sym="sl" />
            </g>
          ))}
          {/* 단 시작 기둥 사슬 */}
          <g className={`${styles.turning} ${moving ? styles.grab : ''}`} {...(round.turning[0] ? grab(round.r, 't', round.turning[0]) : {})} data-tip={moving ? t('moveTurning', { n: num }) : undefined}>
            {round.turning.map((c, i) => (
              <g key={i} transform={place(round.r, 't', c)}>
                {moving && <circle className={styles.hit} r={7} />}
                <StitchGlyph sym="ch" color="var(--seam)" />
              </g>
            ))}
          </g>

          {/* 본 코 */}
          {round.stitches.map((st) => {
            const key = `${st.r}-${st.s}`;
            return (
              <g
                key={key}
                className={`${styles.slot} ${over === `s${key}` ? styles.over : ''}`}
                transform={place(st.r, String(st.s), st)}
                data-tip={
                  interactive
                    ? `${num}단 ${st.s + 1}번째: ${st.standing ? `기둥 사슬 ${st.standing}코 (${STITCHES[st.sym].name} 1코로 셈)` : st.same ? `${STITCHES[st.sym].name} (${st.s === 1 && round.stitches[0]?.standing ? '기둥' : '앞 코'}과 같은 자리)` : STITCHES[st.sym].name}`
                    : undefined
                }
                onClick={interactive && !painting && !moving ? () => (tool ? onAction?.({ type: 'drop', r: st.r, s: st.s, sym: tool, range }) : onAction?.({ type: 'click', r: st.r, s: st.s, range })) : undefined}
                onPointerDown={
                  moving
                    ? (e) => dragger.start(e, st.r, String(st.s), st)
                    : painting
                    ? (e) => {
                        if (e.button !== 0) return;
                        e.preventDefault();
                        if (paintWithKeys(e, st.r, st.s)) return;
                        anchorRef.current = key;
                        setStroke({ keys: [key], erase: colors[key] === paint });
                      }
                    : undefined
                }
                onPointerEnter={painting && stroke ? () => !stroke.keys.includes(key) && setStroke({ ...stroke, keys: [...stroke.keys, key] }) : undefined}
                onContextMenu={
                  interactive
                    ? (e) => {
                        e.preventDefault();
                        if (moving) return;
                        onAction?.({ type: 'delete', r: st.r, s: st.s, range });
                      }
                    : undefined
                }
                {...dropProps(`s${key}`, (sym) => onAction?.({ type: 'drop', r: st.r, s: st.s, sym, range }))}
              >
                {interactive && <circle className={styles.hit} r={Math.max(8, Math.min(13, st.h / 2 + 2))} />}
                <StitchGlyph sym={st.sym} h={st.h} spread={st.spread} loop={st.loop} standing={st.standing} post={st.post} color={ks === 'cur' ? 'var(--accent)' : (colorOf(key) ?? 'var(--ink)')} />
              </g>
            );
          })}

          {/* 단 끝 빼뜨기 */}
          {showSlip && round.slip && (
            <g className={`${styles.slip} ${moving ? styles.grab : ''}`} transform={moving ? shiftOf(shift(round.r, 'p')) : undefined} {...grab(round.r, 'p', round.slip)} data-tip={moving ? t('moveSlip', { n: num }) : undefined}>
              <ellipse cx={round.slip.x} cy={round.slip.y} rx={3.2} ry={3.2} />
              {moving && <circle className={styles.hit} cx={round.slip.x} cy={round.slip.y} r={6} />}
            </g>
          )}

          {/* 나선뜨기(달팽이): 단이 바뀌는 자리 눈금 */}
          {round.tick && (
            <line className={styles.tick} x1={round.tick.x1} y1={round.tick.y1} x2={round.tick.x2} y2={round.tick.y2} />
          )}

          {/* 나선뜨기 시작 표시 */}
          {round.marker && (
            <g transform={`translate(${round.marker.x},${round.marker.y}) rotate(${round.marker.rot})`} className={styles.marker}>
              <path d="M0,4 L-3.5,-3 L3.5,-3 Z" />
            </g>
          )}

          {painting ? (
            // 칠하기 모드 — 단 번호를 누르면 그 단 전체를 칠한다 (모두 이 색이면 지운다)
            <PaintLabel label={round.label} number={num} onClick={() => paintRound(round.r)} />
          ) : (
            <g className={moving ? styles.grab : undefined} transform={moving ? shiftOf(shift(round.r, 'n')) : undefined} {...grab(round.r, 'n', round.label)} data-tip={moving ? t('moveLabel', { n: num }) : undefined}>
              {moving && <circle className={styles.hit} cx={labelCenter(round.label)} cy={round.label.y - 3.5} r={Math.max(8, textWidth(round.label.text, 10) / 2 + 1)} />}
              <text className={styles.label} x={round.label.x} y={round.label.y} textAnchor={round.label.anchor}>
                {round.label.text}
              </text>
            </g>
          )}

          {/* 둘레뜨기: 기둥(단 시작 자리) 끌어 옮기기 · 단별로 정한 자리 되돌리기 */}
          {canSeam && round.seamHandle && (() => {
            const h = round.seamHandle;
            const dragging = seamDrag?.line === h.line;
            const gx = dragging ? seamGhostX(seamDrag.now) : null;
            return (
              <>
                {dragging && (
                  <line className={styles.seamGhost} x1={gx ?? seamEdgeX} x2={gx ?? seamEdgeX} y1={h.y0 - 4} y2={h.y1 + 4} />
                )}
                <rect
                  className={`${styles.seamHandle} ${dragging ? styles.seamDragging : ''}`}
                  x={h.x - 6}
                  y={h.y0}
                  width={12}
                  height={Math.max(12, h.y1 - h.y0)}
                  rx={4}
                  tabIndex={0}
                  role="slider"
                  aria-valuemin={1}
                  aria-valuemax={around!.base}
                  aria-valuenow={dragging ? seamDrag.now : h.from}
                  aria-label={t('seamLabel', { n: num })}
                  data-tip={dragging ? t('seamTo', { k: seamDrag.now }) : t('seamTip', { n: num, k: h.from })}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.preventDefault();
                    e.stopPropagation();
                    // preventDefault 가 포커스까지 막아서, 누른 뒤 ← → 키가 기둥에 가지 않았다
                    e.currentTarget.focus({ preventScroll: true });
                    setSeamDrag({ line: h.line, number: num, from: h.from, now: h.from, prev: h.move?.prevFrom, stops: h.stops });
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                    e.preventDefault();
                    const step = e.key === 'ArrowLeft' ? 1 : -1;
                    // 설 수 있는 자리가 정해진 단이면 다음 자리로 건너뛴다
                    const next = h.stops
                      ? (step > 0 ? h.stops.find((k) => k > h.from) : [...h.stops].reverse().find((k) => k < h.from)) ?? h.from
                      : Math.max(1, Math.min(around!.base, h.from + step));
                    if (next !== h.from) seamTo(h.line, num, next, h.move?.prevFrom);
                  }}
                />
                {h.own && (
                  <g
                    className={styles.seamBadge}
                    role="button"
                    tabIndex={0}
                    aria-label={t('seamReset', { n: num })}
                    data-tip={t('seamReset', { n: num })}
                    onClick={() => onAction?.({ type: 'seam', line: h.line, number: num, from: null })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onAction?.({ type: 'seam', line: h.line, number: num, from: null });
                      }
                    }}
                  >
                    {(() => {
                      const text = t('seamBadge', { k: around!.from });
                      const x = round.label.x + textWidth(round.label.text, 10) + 8;
                      const w = textWidth(text, 9) + 10;
                      return (
                        <>
                          <rect x={x} y={round.label.y - 10} width={w} height={14} rx={3} />
                          <text x={x + 5} y={round.label.y}>
                            {text}
                          </text>
                        </>
                      );
                    })()}
                  </g>
                )}
              </>
            );
          })()}

          {/* 코 사이 끼워넣기 */}
          {interactive &&
            !moving &&
            round.inserts.map((ins) => {
              const key = `i${ins.r}-${ins.after}`;
              return (
                <g
                  key={key}
                  className={`${styles.insert} ${over === key ? styles.over : ''}`}
                  transform={`translate(${ins.x.toFixed(2)},${ins.y.toFixed(2)})`}
                  onClick={tool ? () => onAction?.({ type: 'insert', r: ins.r, after: ins.after, sym: tool, range }) : undefined}
                  {...dropProps(key, (sym) => onAction?.({ type: 'insert', r: ins.r, after: ins.after, sym, range }))}
                >
                  <circle r={5} />
                  <text y={3}>+</text>
                </g>
              );
            })}
        </g>
        );
      })}

      {moving && move && <MoveOverlay layout={layout} move={move} drag={drag} shift={shift} onRotate={dragger.rotate} />}

      {interactive && (
        <g
          className={`${styles.newRound} ${over === 'new' ? styles.over : ''}`}
          transform={layout.newRound.dy ? `translate(0,${layout.newRound.dy})` : undefined}
          onClick={tool ? () => onAction?.({ type: 'addRound', sym: tool }) : undefined}
          {...dropProps('new', (sym) => onAction?.({ type: 'addRound', sym }))}
        >
          <path d={layout.newRound.path} />
          <text x={layout.newRound.x} y={layout.newRound.y}>
            {t('newRound')}
          </text>
        </g>
      )}
    </svg>
  );
});

const shiftOf = ([dx, dy]: Move) => (dx || dy ? `translate(${dx.toFixed(2)},${dy.toFixed(2)})` : undefined);

/** 단 번호 글자의 가운데 x */
function labelCenter(label: { x: number; text: string; anchor: 'start' | 'middle' | 'end' }): number {
  const half = textWidth(label.text, 10) / 2;
  return label.anchor === 'start' ? label.x + half : label.anchor === 'end' ? label.x - half : label.x;
}

/** SVG 글자 너비 어림 — 한글은 글자 크기만큼, 나머지는 그 0.6배 */
function textWidth(text: string, size: number): number {
  let w = 0;
  for (const ch of text) w += /[\u3131-\uD79D]/.test(ch) ? size * 0.92 : size * 0.6;
  return w;
}

/** 칠하기 모드의 단 번호 — 동그라미와 숫자를 같은 점을 가운데로 그린다.
 *  원래 글자는 끝(end)이나 시작(start)에 맞춰 놓여서, 그 점을 그대로 쓰면 동그라미가 숫자 옆으로 밀린다.
 *  평면 도식의 화살표(→ ←)는 숫자 바깥에 따로 그린다. */
const DIGIT_W = 6; // 10px 굵은 숫자 한 자 너비(대략)
const ARROW_GAP = 13; // 화살표와 숫자 사이(화살표 너비 포함)
function PaintLabel({
  label,
  number,
  onClick,
}: {
  label: { x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' };
  number: string;
  onClick: () => void;
}) {
  const t = useTranslations('chart');
  const num = number;
  const half = (num.length * DIGIT_W) / 2;
  const arrowRight = label.text.endsWith('→');
  const arrowLeft = label.text.startsWith('←');
  let cx = label.x;
  if (label.anchor === 'end') cx = label.x - (arrowRight ? ARROW_GAP : 0) - half;
  else if (label.anchor === 'start') cx = label.x + (arrowLeft ? ARROW_GAP : 0) + half;
  const cy = label.y - 3.5;
  return (
    <g className={styles.labelPaint} onClick={onClick} data-tip={t('paintRound', { n: number })}>
      <circle cx={cx} cy={cy} r={Math.max(9, half + 4)} />
      <text className={styles.label} x={cx} y={label.y} textAnchor="middle">
        {num}
      </text>
      {arrowRight && (
        <text className={styles.label} x={label.x} y={label.y} textAnchor="end">
          →
        </text>
      )}
      {arrowLeft && (
        <text className={styles.label} x={label.x} y={label.y} textAnchor="start">
          ←
        </text>
      )}
    </g>
  );
}
