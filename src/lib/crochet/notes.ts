import type { ChartLayout } from './layout/types';
import type { ChartNote } from './types';

// 도식 위에 적은 글자 — 그림에만 있고 도안 글 · 콧수와 상관없다. 도안 글을 고쳐도 적은 자리에 그대로 있다.

export const NOTE_SIZE = { min: 6, max: 60, start: 14 };
export const NOTE_TEXT_MAX = 300;
/** 한 파츠에 적을 수 있는 글자 수(덩이) */
export const NOTE_MAX = 50;
/** 줄 사이 (글자 크기의 배) */
export const NOTE_LINE = 1.45;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 줄마다 너비를 재는 법 — 화면에서는 실제 글꼴로, 서버에서는 어림으로 */
export type Measure = (line: string, note: ChartNote) => number;

const roughWidth: Measure = (line, note) => {
  let w = 0;
  for (const ch of line) w += /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7a3\uff00-\uffef]/.test(ch) ? 0.96 : 0.6;
  return w * note.size * (note.bold ? 1.05 : 1);
};

/** 맞춤 기준점에서 왼쪽으로 나가는 몫 */
export const leftShare = (align: ChartNote['align']) => (align === 'left' ? 0 : align === 'right' ? 1 : 0.5);

/** 글자가 차지하는 자리 */
export function noteBox(note: ChartNote, measure: Measure = roughWidth): Box {
  const lines = note.text.split('\n');
  const w = Math.max(note.size * 0.3, ...lines.map((l) => measure(l, note)));
  return { x: note.x - w * leftShare(note.align), y: note.y - note.size * 0.95, w, h: note.size * (1.2 + (lines.length - 1) * NOTE_LINE) };
}

/** 도식에 글자를 얹는다. 도식 밖에 적은 글자는 그만큼 종이를 넓힌다 */
export function applyNotes(layout: ChartLayout, notes: ChartNote[] | undefined, frame = layout.viewBox): ChartLayout {
  if (!notes?.length) return layout;
  const [vx, vy, vw, vh] = layout.viewBox;
  let [x0, y0, x1, y1] = [vx, vy, vx + vw, vy + vh];
  for (const n of notes) {
    const b = noteBox(n);
    x0 = Math.min(x0, b.x - 12);
    y0 = Math.min(y0, b.y - 12);
    x1 = Math.max(x1, b.x + b.w + 12);
    y1 = Math.max(y1, b.y + b.h + 12);
  }
  return { ...layout, notes, frame, viewBox: [x0, y0, x1 - x0, y1 - y0] };
}

/** 글자 하나를 넣거나 바꾼다. 빈 글자는 지운다. 남은 것이 없으면 undefined */
export function putNote(notes: ChartNote[] | undefined, note: ChartNote): ChartNote[] | undefined {
  if (!note.text.trim()) return removeNote(notes, note.id);
  const list = notes ?? [];
  return list.some((n) => n.id === note.id) ? list.map((n) => (n.id === note.id ? note : n)) : [...list, note];
}

export function removeNote(notes: ChartNote[] | undefined, id: string): ChartNote[] | undefined {
  const left = notes?.filter((n) => n.id !== id);
  return left?.length ? left : undefined;
}

/** 맞춤을 바꿔도 글자 덩이는 그 자리에 있게 기준점을 옮긴다 */
export function alignNote(note: ChartNote, align: ChartNote['align'], measure?: Measure): ChartNote {
  const b = noteBox(note, measure);
  const { align: _old, ...rest } = note;
  return { ...rest, x: tenth(b.x + b.w * leftShare(align)), ...(align ? { align } : {}) };
}

/** 왼쪽 위를 붙잡고 크기를 바꾼다 */
export function resizeNote(note: ChartNote, size: number, measure?: Measure): ChartNote {
  const next = Math.round(Math.max(NOTE_SIZE.min, Math.min(NOTE_SIZE.max, size)));
  const b = noteBox(note, measure);
  const w = noteBox({ ...note, size: next }, measure).w;
  return { ...note, size: next, x: tenth(b.x + w * leftShare(note.align)), y: tenth(b.y + next * 0.95) };
}

export const tenth = (v: number) => Math.round(v * 10) / 10;

const SNAP = 3;

/** 끄는 글자의 가운데를 도식 가운데 · 다른 글자의 가운데에, 왼쪽 끝을 다른 글자의 왼쪽 끝에 맞춘다. x · y 는 안내선 자리 */
export function snapNote(note: ChartNote, dx: number, dy: number, others: ChartNote[], frame: ChartLayout['viewBox'], measure?: Measure): { dx: number; dy: number; x?: number; y?: number } {
  const b = noteBox(note, measure);
  const boxes = others.map((n) => noteBox(n, measure));
  const pull = (pairs: [number, number][], d: number) => {
    let best: { d: number; at: number } | null = null;
    for (const [own, to] of pairs) {
      const need = to - own;
      if (Math.abs(need - d) <= SNAP && (!best || Math.abs(need - d) < Math.abs(best.d - d))) best = { d: need, at: to };
    }
    return best;
  };
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const x = pull([[cx, frame[0] + frame[2] / 2], ...boxes.flatMap((o): [number, number][] => [[cx, o.x + o.w / 2], [b.x, o.x]])], dx);
  const y = pull([[cy, frame[1] + frame[3] / 2], ...boxes.map((o): [number, number] => [cy, o.y + o.h / 2])], dy);
  return { dx: x ? x.d : dx, dy: y ? y.d : dy, x: x?.at, y: y?.at };
}
