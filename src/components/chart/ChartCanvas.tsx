'use client';

import { forwardRef, useState } from 'react';
import type { ChartLayout } from '@/lib/crochet/layout';
import { STITCHES } from '@/lib/crochet/stitches';
import type { StitchId } from '@/lib/crochet/types';
import { StitchGlyph } from './StitchGlyph';
import styles from './ChartCanvas.module.css';

export type ChartAction =
  | { type: 'drop'; r: number; s: number; sym: StitchId }
  | { type: 'click'; r: number; s: number }
  | { type: 'insert'; r: number; after: number; sym: StitchId }
  | { type: 'delete'; r: number; s: number }
  | { type: 'addRound'; sym: StitchId };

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
  /** 칠하기 모드 (실 색상 켬 · 기호 안 고름) — 코를 누르면 색만 칠한다 */
  painting?: boolean;
}

function readDrag(e: React.DragEvent): StitchId | null {
  const v = e.dataTransfer.getData(DRAG_MIME) || e.dataTransfer.getData('text/plain');
  return v && v in STITCHES ? (v as StitchId) : null;
}

/** 기호 도안 SVG. interactive=false 면 인쇄/미리보기용 정적 렌더. */
export const ChartCanvas = forwardRef<SVGSVGElement, Props>(function ChartCanvas(
  { layout, colors, interactive = true, tool = null, zoom = 1, onAction, showSlip = true, highlight = null, painting = false },
  ref,
) {
  const [over, setOver] = useState<string | null>(null);
  const [vx, vy, vw, vh] = layout.viewBox;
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
      className={`${styles.svg} ${interactive ? styles.interactive : ''} ${tool ? styles.toolMode : ''} ${painting && !tool ? styles.paintMode : ''}`}
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      width={vw * zoom}
      height={vh * zoom}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="코바늘 기호 도안"
    >
      <g className={styles.guides}>
        {layout.rounds.map((r) => (
          <path key={`g${r.r}`} d={r.guide} />
        ))}
      </g>

      {layout.seam && (
        <polyline className={styles.seam} points={layout.seam.points} />
      )}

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
      {highlight != null && layout.rounds[highlight] && (
        <g className={styles.focus} aria-hidden>
          {layout.rounds[highlight].stitches.map((st) => (
            <circle key={st.s} cx={st.x.toFixed(2)} cy={st.y.toFixed(2)} r={Math.max(7, st.h / 2 + 3)} />
          ))}
        </g>
      )}

      {layout.rounds.map((round) => (
        <g key={`r${round.r}`}>
          {/* 단 시작 기둥 사슬 */}
          <g className={styles.turning}>
            {round.turning.map((c, i) => (
              <g key={i} transform={`translate(${c.x.toFixed(2)},${c.y.toFixed(2)}) rotate(${c.rot.toFixed(1)})`}>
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
                transform={`translate(${st.x.toFixed(2)},${st.y.toFixed(2)}) rotate(${st.rot.toFixed(1)})`}
                onClick={interactive ? () => (tool ? onAction?.({ type: 'drop', r: st.r, s: st.s, sym: tool }) : onAction?.({ type: 'click', r: st.r, s: st.s })) : undefined}
                onContextMenu={
                  interactive
                    ? (e) => {
                        e.preventDefault();
                        onAction?.({ type: 'delete', r: st.r, s: st.s });
                      }
                    : undefined
                }
                {...dropProps(`s${key}`, (sym) => onAction?.({ type: 'drop', r: st.r, s: st.s, sym }))}
              >
                {interactive && <circle className={styles.hit} r={Math.max(8, Math.min(13, st.h / 2 + 2))} />}
                <StitchGlyph sym={st.sym} h={st.h} spread={st.spread} loop={st.loop} standing={st.standing} color={colors[key] ?? 'var(--ink)'} />
                {interactive && <title>{`${round.number}단 ${st.s + 1}번째: ${st.standing ? `기둥 사슬 ${st.standing}코 (${STITCHES[st.sym].name} 1코로 셈)` : st.same ? `${STITCHES[st.sym].name} (${st.s === 1 && round.stitches[0]?.standing ? '기둥' : '앞 코'}과 같은 자리)` : STITCHES[st.sym].name}`}</title>}
              </g>
            );
          })}

          {/* 단 끝 빼뜨기 */}
          {showSlip && round.slip && (
            <g className={styles.slip}>
              <ellipse cx={round.slip.x} cy={round.slip.y} rx={3.2} ry={3.2} />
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

          <text className={styles.label} x={round.label.x} y={round.label.y} textAnchor={round.label.anchor}>
            {round.label.text}
          </text>

          {/* 코 사이 끼워넣기 */}
          {interactive &&
            round.inserts.map((ins) => {
              const key = `i${ins.r}-${ins.after}`;
              return (
                <g
                  key={key}
                  className={`${styles.insert} ${over === key ? styles.over : ''}`}
                  transform={`translate(${ins.x.toFixed(2)},${ins.y.toFixed(2)})`}
                  onClick={tool ? () => onAction?.({ type: 'insert', r: ins.r, after: ins.after, sym: tool }) : undefined}
                  {...dropProps(key, (sym) => onAction?.({ type: 'insert', r: ins.r, after: ins.after, sym }))}
                >
                  <circle r={5} />
                  <text y={3}>+</text>
                </g>
              );
            })}
        </g>
      ))}

      {interactive && (
        <g
          className={`${styles.newRound} ${over === 'new' ? styles.over : ''}`}
          onClick={tool ? () => onAction?.({ type: 'addRound', sym: tool }) : undefined}
          {...dropProps('new', (sym) => onAction?.({ type: 'addRound', sym }))}
        >
          <path d={layout.newRound.path} />
          <text x={layout.newRound.x} y={layout.newRound.y}>
            + 새 단 추가
          </text>
        </g>
      )}
    </svg>
  );
});
