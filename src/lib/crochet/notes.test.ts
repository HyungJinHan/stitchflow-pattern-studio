import { describe, expect, it } from 'vitest';
import { partSchema } from '@/lib/schemas';
import { layoutPart } from './layout';
import { alignNote, noteBox, putNote, removeNote, resizeNote, snapNote } from './notes';
import { parsePattern } from './parser';
import { toProjectSummary } from './summary';
import type { ChartNote, Part, Project } from './types';

const ring: Part = { id: 'a', name: 'a', qty: 1, shape: 'circle', join: 'joined', text: '시작: 원형뜨기\n1단: 짧은뜨기 6코\n2단: 늘리기 6번', colors: {} };
const note: ChartNote = { id: 'n1', x: 0, y: 0, text: '가방 바닥', size: 14 };
const draw = (p: Part) => layoutPart(parsePattern(p.text), p);

describe('도식 위에 적은 글자', () => {
  it('코 자리는 그대로 두고, 도식 밖에 적으면 종이만 넓힌다', () => {
    const base = draw(ring);
    const inside = draw({ ...ring, notes: [note] });
    expect(inside.viewBox).toEqual(base.viewBox);
    const out = draw({ ...ring, notes: [{ ...note, y: -300 }] });
    expect(out.rounds).toEqual(base.rounds);
    expect(out.viewBox[1]).toBeLessThan(-300);
    expect(out.viewBox[1] + out.viewBox[3]).toBeCloseTo(base.viewBox[1] + base.viewBox[3]);
    expect(out.frame).toEqual(base.viewBox);
  });

  it('도안 글을 고쳐도 적은 자리에 있다', () => {
    expect(draw({ ...ring, text: `${ring.text}\n3단: 짧은뜨기 12코`, notes: [note] }).notes).toEqual([note]);
  });

  it('넣고 바꾸고 지운다. 빈 글자는 남기지 않는다', () => {
    const one = putNote(undefined, note);
    expect(one).toEqual([note]);
    expect(putNote(one, { ...note, text: '몸통' })?.[0].text).toBe('몸통');
    expect(putNote(one, { ...note, text: ' \n' })).toBeUndefined();
    expect(removeNote(one, 'n1')).toBeUndefined();
  });

  it('맞춤이나 크기를 바꿔도 왼쪽 위 자리는 그대로다', () => {
    const b = noteBox(note);
    const left = noteBox(alignNote(note, 'left'));
    const big = noteBox(resizeNote(note, 28));
    expect(left.x).toBeCloseTo(b.x, 0);
    expect(big.x).toBeCloseTo(b.x, 0);
    expect(big.y).toBeCloseTo(b.y, 0);
    expect(big.w).toBeCloseTo(b.w * 2, 0);
    expect(resizeNote(note, 999).size).toBe(60);
  });

  it('도식 가운데 가까이 끌면 달라붙는다', () => {
    const s = snapNote({ ...note, x: 40, y: 80 }, -38.5, 0, [], [-100, -100, 200, 200]);
    expect(s.dx).toBeCloseTo(-40);
    expect(s.x).toBe(0);
    expect(s.y).toBeUndefined();
  });

  it('저장할 수 있는 모양인지 확인하고, 작품 카드에도 싣는다', () => {
    expect(partSchema.parse({ ...ring, notes: [{ ...note, color: '#dc2626', align: 'left', bold: true }] }).notes).toHaveLength(1);
    expect(partSchema.safeParse({ ...ring, notes: [{ ...note, color: 'red;x' }] }).success).toBe(false);
    expect(partSchema.safeParse({ ...ring, notes: [{ ...note, text: 'ㄱ'.repeat(301) }] }).success).toBe(false);
    const project = { id: 'p', title: 't', updatedAt: '', photoUrl: null, data: { parts: [{ ...ring, notes: [note] }], activePartId: 'a' } } as unknown as Project;
    expect(toProjectSummary(project).preview?.notes).toEqual([note]);
  });
});
