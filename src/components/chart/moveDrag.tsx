'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChartLayout, PlacedStitch } from '@/lib/crochet/layout';
import { moveShares, snapMove, type Move, type MoveKey, type Snapped } from '@/lib/crochet/moves';
import type { ChartAction, MoveTool } from './ChartCanvas';
import { StitchGlyph } from './StitchGlyph';
import styles from './ChartCanvas.module.css';

// 위치 옮기기: 끄는 동안에는 화면에서만 움직이고, 손을 떼면 한 번에 저장한다 (되돌리기도 한 번)

interface Drag {
  pointer: number;
  svg: SVGSVGElement;
  r: number;
  key: MoveKey;
  /** 끄는 것의 처음 자리 (도식 좌표) */
  at: { x: number; y: number };
  /** 처음 누른 자리 — 화면 좌표(조금 떨린 것은 누르기로) · 도식 좌표 */
  screen: { x: number; y: number };
  start: { x: number; y: number };
  shares: Record<MoveKey, number>;
  moved: boolean;
  now: Snapped;
  /** 돌리는 중이면 처음 각도 · 지금 돌린 만큼 */
  turn?: { from: number; base: number; now: number };
}

const ZERO: Move = [0, 0, 0];
const angle = (c: { x: number; y: number }, p: { x: number; y: number }) => (Math.atan2(p.y - c.y, p.x - c.x) * 180) / Math.PI;
const wrap = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;
/** 돌릴 때 15도마다 살짝 달라붙는 폭 */
const TURN_SNAP = 3;

export function toChart(svg: SVGSVGElement, e: { clientX: number; clientY: number }) {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
  return { x: p.x, y: p.y };
}

export function useMoveDrag(layout: ChartLayout, tool: MoveTool | null, onAction?: (a: ChartAction) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const ref = useRef(drag);
  ref.current = drag;
  const latest = useRef({ layout, onAction });
  latest.current = { layout, onAction };

  const begin = (e: React.PointerEvent<SVGElement>, r: number, key: MoveKey, at: { x: number; y: number }, shares: Record<MoveKey, number>, turnBase?: number) => {
    if (e.button !== 0 || !e.isPrimary || ref.current) return;
    const svg = e.currentTarget.ownerSVGElement;
    const start = svg && toChart(svg, e);
    if (!svg || !start) return;
    e.preventDefault();
    e.stopPropagation();
    setDrag({
      pointer: e.pointerId,
      svg,
      r,
      key,
      at: { x: at.x, y: at.y },
      screen: { x: e.clientX, y: e.clientY },
      start,
      shares,
      moved: false,
      now: { dx: 0, dy: 0 },
      ...(turnBase === undefined ? {} : { turn: { from: angle(at, start), base: turnBase, now: 0 } }),
    });
  };

  const start = (e: React.PointerEvent<SVGElement>, r: number, key: MoveKey, at: { x: number; y: number }) => {
    if (!tool || e.button !== 0) return;
    const round = layout.rounds.find((rd) => rd.r === r);
    if (!round) return;
    tool.onSelect({ r, key });
    begin(e, r, key, at, moveShares(round, key, tool.mode, tool.width, tool.closed));
  };
  const rotate = (e: React.PointerEvent<SVGElement>, st: PlacedStitch) => begin(e, st.r, String(st.s), st, { [st.s]: 1 }, st.rot);

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const d = ref.current;
      if (!d || e.pointerId !== d.pointer) return;
      if (!d.moved && Math.hypot(e.clientX - d.screen.x, e.clientY - d.screen.y) < 4) return;
      const p = toChart(d.svg, e);
      if (!p) return;
      if (d.turn) {
        const raw = wrap(angle(d.at, p) - d.turn.from);
        const total = d.turn.base + raw;
        const near = Math.round(total / 15) * 15;
        const now = Math.abs(raw) < TURN_SNAP ? 0 : Math.abs(total - near) < TURN_SNAP ? near - d.turn.base : raw;
        setDrag({ ...d, moved: true, turn: { ...d.turn, now } });
      } else {
        setDrag({ ...d, moved: true, now: snapMove(latest.current.layout, d.r, d.at, d.shares, p.x - d.start.x, p.y - d.start.y) });
      }
    };
    const onEnd = (e: PointerEvent) => {
      const d = ref.current;
      if (!d || e.pointerId !== d.pointer) return;
      setDrag(null);
      if (e.type === 'pointercancel' || !d.moved) return;
      const deltas: Record<MoveKey, Move> = d.turn
        ? { [d.key]: [0, 0, d.turn.now] }
        : Object.fromEntries(Object.entries(d.shares).map(([k, w]) => [k, [d.now.dx * w, d.now.dy * w, 0] as Move]));
      if (Object.values(deltas).some((m) => m.some((v) => v !== 0))) latest.current.onAction?.({ type: 'move', r: d.r, deltas });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
    // 누르기 시작할 때 한 번만 건다
  }, [drag !== null]);

  /** 끄는 동안 더해지는 자리 */
  const shift = (r: number, key: MoveKey): Move => {
    if (!drag || drag.r !== r || !drag.moved) return ZERO;
    const w = drag.shares[key];
    if (!w) return ZERO;
    return drag.turn ? [0, 0, drag.turn.now] : [drag.now.dx * w, drag.now.dy * w, 0];
  };

  return { drag, start, rotate, shift };
}

/** 고른 코 동그라미 · 함께 움직이는 코 · 돌리기 점 · 원래 자리 · 줄 맞춤 점선 */
export function MoveOverlay({
  layout,
  move,
  drag,
  shift,
  onRotate,
}: {
  layout: ChartLayout;
  move: MoveTool;
  drag: Drag | null;
  shift: (r: number, key: MoveKey) => Move;
  onRotate: (e: React.PointerEvent<SVGElement>, st: PlacedStitch) => void;
}) {
  const sel = move.selected;
  const round = sel && layout.rounds.find((rd) => rd.r === sel.r);
  if (!sel || !round) return null;
  const shares = moveShares(round, sel.key, move.mode, move.width, move.closed);
  const [vx, vy, vw, vh] = layout.viewBox;
  const main = round.stitches.find((st) => String(st.s) === sel.key);
  const size = (st: PlacedStitch) => Math.max(8, st.h / 2 + 2);
  const at = (st: PlacedStitch) => {
    const [dx, dy, dr] = shift(st.r, String(st.s));
    return { x: st.x + dx, y: st.y + dy, rot: st.rot + dr };
  };
  const extra = sel.key === 'p' ? round.slip : sel.key === 't' ? round.turning[Math.floor(round.turning.length / 2)] : null;
  const [ex, ey] = shift(sel.r, sel.key);
  return (
    <>
      <g className={styles.hitLayer} aria-hidden>
        {drag?.moved &&
          round.stitches
            .filter((st) => shares[String(st.s)])
            .map((st) => (
              <g key={`g${st.s}`} opacity={0.18} transform={`translate(${st.x.toFixed(2)},${st.y.toFixed(2)}) rotate(${st.rot.toFixed(1)})`}>
                <StitchGlyph sym={st.sym} h={st.h} spread={st.spread} loop={st.loop} standing={st.standing} post={st.post} color="var(--ink)" />
              </g>
            ))}
        {round.stitches
          .filter((st) => shares[String(st.s)])
          .map((st) => {
            const p = at(st);
            return <circle key={st.s} className={st === main ? styles.hitMain : styles.hitNear} cx={p.x} cy={p.y} r={size(st)} />;
          })}
        {extra && <circle className={styles.hitMain} cx={extra.x + ex} cy={extra.y + ey} r={sel.key === 'p' ? 7 : Math.max(9, round.turning.length * 5)} />}
        {drag?.moved && !drag.turn && drag.now.x !== undefined && <line className={styles.hitGuide} x1={drag.now.x} x2={drag.now.x} y1={vy} y2={vy + vh} />}
        {drag?.moved && !drag.turn && drag.now.y !== undefined && <line className={styles.hitGuide} x1={vx} x2={vx + vw} y1={drag.now.y} y2={drag.now.y} />}
      </g>
      {main && move.mode === 'one' && (() => {
        const p = at(main);
        const r = size(main);
        return (
          <g className={styles.hitTurn} transform={`translate(${p.x.toFixed(2)},${p.y.toFixed(2)}) rotate(${p.rot.toFixed(1)})`} onPointerDown={(e) => onRotate(e, main)}>
            <line y1={-r} y2={-r - 8} />
            <circle cy={-r - 11} r={3.4} />
            <circle className={styles.hit} cy={-r - 11} r={9} />
          </g>
        );
      })()}
    </>
  );
}
