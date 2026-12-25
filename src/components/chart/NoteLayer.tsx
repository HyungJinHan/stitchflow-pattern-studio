'use client';

import { useEffect, useRef, useState } from 'react';
import { measureNote, noteWeight } from '@/lib/client/noteMeasure';
import type { ChartLayout } from '@/lib/crochet/layout';
import { NOTE_LINE, noteBox, resizeNote, snapNote, tenth } from '@/lib/crochet/notes';
import type { ChartNote } from '@/lib/crochet/types';
import { toChart } from './moveDrag';
import styles from './ChartCanvas.module.css';

/** 글자 넣기 모드 */
export interface TextTool {
  selected: string | null;
  /** 지금 치고 있는 글자 — 도식 위 입력 칸이 대신 보여 준다 */
  editing: string | null;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
  onChange: (note: ChartNote, what: 'moved' | 'size') => void;
}

interface Drag {
  pointer: number;
  svg: SVGSVGElement;
  id: string;
  kind: 'move' | 'size';
  screen: { x: number; y: number };
  start: { x: number; y: number };
  moved: boolean;
  /** 지금 모습 · 줄 맞춤 안내선 */
  now: ChartNote;
  x?: number;
  y?: number;
}

/** 도식 위에 적은 글자. tool 이 있으면 끌어 옮기고 · 모서리 점으로 크기를 바꾼다 (손을 떼면 한 번에 저장) */
export function NoteLayer({ layout, tool }: { layout: ChartLayout; tool: TextTool | null }) {
  const notes = layout.notes ?? [];
  const [drag, setDrag] = useState<Drag | null>(null);
  const ref = useRef(drag);
  ref.current = drag;
  const latest = useRef({ layout, tool });
  latest.current = { layout, tool };
  /** 이미 고른 글자를 끌지 않고 눌렀다 떼면 고쳐 쓴다 */
  const again = useRef(false);

  const begin = (e: React.PointerEvent<SVGElement>, note: ChartNote, kind: Drag['kind']) => {
    if (!tool || e.button !== 0 || !e.isPrimary || ref.current) return;
    const svg = e.currentTarget.ownerSVGElement;
    const start = svg && toChart(svg, e);
    if (!svg || !start) return;
    again.current = kind === 'move' && tool.selected === note.id;
    tool.onSelect(note.id);
    setDrag({ pointer: e.pointerId, svg, id: note.id, kind, screen: { x: e.clientX, y: e.clientY }, start, moved: false, now: note });
  };

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const d = ref.current;
      if (!d || e.pointerId !== d.pointer) return;
      if (!d.moved && Math.hypot(e.clientX - d.screen.x, e.clientY - d.screen.y) < 4) return;
      again.current = false;
      const { layout: L } = latest.current;
      const note = L.notes?.find((n) => n.id === d.id);
      const p = toChart(d.svg, e);
      if (!note || !p) return;
      if (d.kind === 'size') {
        const b = noteBox(note, measureNote);
        const far = (q: { x: number; y: number }) => Math.max(1, Math.hypot(Math.max(0, q.x - b.x), Math.max(0, q.y - b.y)));
        setDrag({ ...d, moved: true, now: resizeNote(note, (note.size * far(p)) / far(d.start), measureNote) });
      } else {
        const s = snapNote(note, p.x - d.start.x, p.y - d.start.y, L.notes!.filter((n) => n.id !== d.id), L.frame ?? L.viewBox, measureNote);
        setDrag({ ...d, moved: true, now: { ...note, x: tenth(note.x + s.dx), y: tenth(note.y + s.dy) }, x: s.x, y: s.y });
      }
    };
    const onEnd = (e: PointerEvent) => {
      const d = ref.current;
      if (!d || e.pointerId !== d.pointer) return;
      setDrag(null);
      if (e.type !== 'pointercancel' && d.moved) latest.current.tool?.onChange(d.now, d.kind === 'size' ? 'size' : 'moved');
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

  const [vx, vy, vw, vh] = layout.viewBox;
  return (
    <g>
      {notes.map((saved) => {
        if (tool?.editing === saved.id) return null;
        const note = drag?.id === saved.id ? drag.now : saved;
        const box = tool ? noteBox(note, measureNote) : null;
        const on = tool?.selected === saved.id;
        return (
          <g
            key={saved.id}
            data-note={saved.id}
            onPointerDown={tool ? (e) => begin(e, saved, 'move') : undefined}
            onClick={tool ? () => again.current && tool.onEdit(saved.id) : undefined}
          >
            {box && <rect className={styles.hit} x={box.x - 4} y={box.y - 2} width={box.w + 8} height={box.h + 4} />}
            <text
              className={styles.note}
              style={note.color ? { fill: note.color } : undefined}
              fontSize={note.size}
              fontWeight={noteWeight(note)}
              fontStyle={note.italic ? 'italic' : undefined}
              textAnchor={note.align === 'left' ? 'start' : note.align === 'right' ? 'end' : 'middle'}
              xmlSpace="preserve"
            >
              {note.text.split('\n').map((line, i) => (
                <tspan key={i} x={note.x} y={tenth(note.y + i * note.size * NOTE_LINE)}>
                  {line}
                </tspan>
              ))}
            </text>
            {box && on && (
              <>
                <rect className={styles.hitBox} x={box.x - 4} y={box.y - 2} width={box.w + 8} height={box.h + 4} rx={3} />
                <g className={styles.hitSize} transform={`translate(${tenth(box.x + box.w + 4)},${tenth(box.y + box.h + 2)})`} onPointerDown={(e) => { e.stopPropagation(); begin(e, saved, 'size'); }}>
                  <circle className={styles.hit} r={10} />
                  <circle r={3.6} />
                </g>
              </>
            )}
          </g>
        );
      })}
      {drag?.moved && drag.x !== undefined && <line className={styles.hitGuide} x1={drag.x} x2={drag.x} y1={vy} y2={vy + vh} />}
      {drag?.moved && drag.y !== undefined && <line className={styles.hitGuide} x1={vx} x2={vx + vw} y1={drag.y} y2={drag.y} />}
    </g>
  );
}
