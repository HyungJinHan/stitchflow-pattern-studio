import type { Measure } from '@/lib/crochet/notes';
import type { ChartNote } from '@/lib/crochet/types';

let ctx: CanvasRenderingContext2D | null = null;

/** 화면 글꼴로 맞춘 캔버스 — 도식 글자의 너비를 잰다 (브라우저에서만) */
function pen(note: Pick<ChartNote, 'bold' | 'italic'>, size: number): CanvasRenderingContext2D | null {
  ctx ??= document.createElement('canvas').getContext('2d');
  if (ctx) ctx.font = `${note.italic ? 'italic ' : ''}${noteWeight(note)} ${size}px ${getComputedStyle(document.body).fontFamily}`;
  return ctx;
}

export const noteWeight = (note: Pick<ChartNote, 'bold'>) => (note.bold ? 700 : 500);

export const measureNote: Measure = (line, note) => pen(note, note.size)?.measureText(line).width ?? line.length * note.size;

/** 줄 높이 line(px) 안에서 첫 줄 글자 밑선이 놓이는 높이 */
export function baselineIn(note: Pick<ChartNote, 'bold' | 'italic'>, size: number, line: number): number {
  const m = pen(note, size)?.measureText('가');
  const up = m?.fontBoundingBoxAscent ?? size * 0.95;
  const down = m?.fontBoundingBoxDescent ?? size * 0.25;
  return (line - up - down) / 2 + up;
}
