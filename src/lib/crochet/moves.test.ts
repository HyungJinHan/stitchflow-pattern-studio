import { describe, expect, it } from 'vitest';
import { partSchema } from '@/lib/schemas';
import { layoutPart } from './layout';
import { addMoves, clearMoves, followWeight, moveKind, moveShares } from './moves';
import { parsePattern } from './parser';
import type { Part } from './types';

const flat: Part = { id: 'a', name: 'a', qty: 1, shape: 'flat', join: 'joined', text: '시작: 사슬 8코\n1단: 짧은뜨기 8코\n2단: 짧은뜨기 8코\n3단: 짧은뜨기 8코', colors: {} };
const ring: Part = { ...flat, shape: 'circle', text: '시작: 원형뜨기\n1단: 짧은뜨기 6코\n2단: 늘리기 6번' };
const draw = (p: Part) => layoutPart(parsePattern(p.text), p);

describe('도식에서 끌어 옮긴 자리', () => {
  it('옮긴 코만 자리가 바뀌고 나머지는 그대로다', () => {
    const base = draw(flat);
    const moved = draw({ ...flat, moves: addMoves(undefined, 1, 8, moveKind(flat), { 3: [4, 10, 20] }) });
    const a = base.rounds[1].stitches[3];
    const b = moved.rounds[1].stitches[3];
    expect([b.x - a.x, b.y - a.y, b.rot - a.rot].map((v) => Math.round(v))).toEqual([4, 10, 20]);
    expect(moved.rounds[1].stitches[2]).toEqual(base.rounds[1].stitches[2]);
    expect(moved.rounds[0].stitches).toEqual(base.rounds[0].stitches);
  });

  it('글을 고쳐 코 수가 바뀐 단만 원래 자리로 돌아가고, 다른 단은 남는다', () => {
    const k = moveKind(flat);
    const moves = addMoves(addMoves(undefined, 0, 8, k, { 0: [0, 9, 0] }), 1, 8, k, { 0: [0, 9, 0] });
    const text = flat.text.replace('2단: 짧은뜨기 8코', '2단: 짧은뜨기 7코');
    const base = draw({ ...flat, text });
    const now = draw({ ...flat, text, moves });
    expect(now.rounds[1].stitches).toEqual(base.rounds[1].stitches);
    expect(now.rounds[0].stitches[0].y - base.rounds[0].stitches[0].y).toBeCloseTo(9);
  });

  it('모양을 바꾸면 옮긴 자리를 쓰지 않는다', () => {
    const moves = addMoves(undefined, 0, 6, moveKind(ring), { 0: [5, 5, 0] });
    const oval = { ...ring, shape: 'oval' as const };
    expect(draw({ ...oval, moves }).rounds[0].stitches).toEqual(draw(oval).rounds[0].stitches);
  });

  it('옆 코는 멀수록 덜 따라오고, 둥근 단은 처음과 끝이 이어진다', () => {
    expect(followWeight(0, 3)).toBe(1);
    expect(followWeight(1, 3)).toBeGreaterThan(followWeight(2, 3));
    expect(followWeight(4, 3)).toBe(0);
    const rd = draw(ring).rounds[0];
    expect(Object.keys(moveShares(rd, '0', 'near', 1, true)).sort()).toEqual(['0', '1', '5']);
    expect(Object.keys(moveShares(rd, '0', 'near', 1, false)).sort()).toEqual(['0', '1']);
    expect(moveShares(rd, '0', 'one', 3, true)).toEqual({ 0: 1 });
    expect(moveShares(rd, '0', 'row', 3, true)).toMatchObject({ 0: 1, 5: 1, t: 1, p: 1, n: 1 });
  });

  it('제자리로 돌아오면 저장한 것도 없어진다', () => {
    const k = moveKind(flat);
    const one = addMoves(undefined, 1, 8, k, { 3: [4, 0, 0], 4: [2, 0, 0] });
    expect(addMoves(one, 1, 8, k, { 3: [-4, 0, 0], 4: [-2, 0, 0] })).toBeUndefined();
    expect(clearMoves(one, 1, ['3'])).toEqual({ 1: { n: 8, k, s: { 4: [2, 0, 0] } } });
    expect(clearMoves(one, 1, ['3', '4'])).toBeUndefined();
  });

  it('도식 밖으로 옮기면 그림 칸이 넓어진다', () => {
    const base = draw(flat);
    const far = draw({ ...flat, moves: addMoves(undefined, 2, 8, moveKind(flat), { 0: [0, -200, 0] }) });
    expect(far.viewBox[1]).toBeLessThan(base.viewBox[1]);
    expect(far.newRound.dy).toBe(-200);
    expect(far.viewBox[1] + far.viewBox[3]).toBeCloseTo(base.viewBox[1] + base.viewBox[3]);
  });

  it('기둥 · 빼뜨기 · 단 번호도 옮겨진다', () => {
    const base = draw(ring).rounds[0];
    const now = draw({ ...ring, moves: addMoves(undefined, 0, 6, moveKind(ring), { t: [1, 2, 0], p: [3, 0, 0], n: [0, 5, 0] }) }).rounds[0];
    expect(now.turning[0].y - base.turning[0].y).toBeCloseTo(2);
    expect(now.slip!.x - base.slip!.x).toBeCloseTo(3);
    expect(now.label.y - base.label.y).toBeCloseTo(5);
  });

  it('둘레뜨기 가운데 생략: 옮긴 코는 접힌 자리에 숨지 않는다', () => {
    const wide: Part = { ...flat, flatDir: 'round', aroundView: 'fold', text: '시작: 사슬 40코 원형코\n1단: 짧은뜨기 40코\n2단: 짧은뜨기 40코' };
    expect(draw(wide).rounds[0].stitches.some((st) => st.s === 20)).toBe(false);
    const moved = draw({ ...wide, moves: addMoves(undefined, 0, 40, moveKind(wide), { 20: [0, 6, 0] }) });
    expect(moved.rounds[0].stitches.some((st) => st.s === 20)).toBe(true);
  });

  it('저장 형식을 통과하고, 숫자가 아닌 값은 막는다', () => {
    const moves = addMoves(undefined, 1, 8, moveKind(flat), { 3: [4, 10.26, 20], t: [1, 0, 0] });
    expect(partSchema.parse({ ...flat, moves }).moves).toEqual(moves);
    expect(partSchema.safeParse({ ...flat, moves: { 1: { n: 8, k: 'flat-turn', s: { 3: ['a', 0, 0] } } } }).success).toBe(false);
  });
});
