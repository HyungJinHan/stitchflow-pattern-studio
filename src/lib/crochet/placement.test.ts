import { afterEach, describe, expect, it } from 'vitest';
import { setCustomLibrary } from './custom';
import { computeLayout } from './layout';
import { parsePattern } from './parser';
import { placementOf } from './placement';
import type { CustomSymbol } from './types';

const v: CustomSymbol = { id: 'u_v', name: '브이', short: '브이', kind: 'parts', parts: [{ sym: 'fpdc', x: 0, y: 0, scale: 1, rot: 0 }], consume: 1, produce: 1, height: 3, group: '' };
const at = (text: string, shape: 'flat' | 'circle', height = 3) => {
  setCustomLibrary([{ ...v, height }]);
  return placementOf(computeLayout(parsePattern(text), { shape, join: 'joined' }), 'u_v');
};
afterEach(() => setCustomLibrary([]));

describe('도식에서 기호가 놓인 자리', () => {
  it('평면: 코 간격 19, 양옆 앱 기호', () => {
    const p = at('시작: 사슬 10코\n1단: 한길긴뜨기 10코\n2단: 한길긴뜨기 4코, 브이 1코, 한길긴뜨기 5코', 'flat');
    expect(p.h).toBe(33);
    expect(p.sides.map((s) => [s.sym, Math.abs(Math.round(s.x)), Math.round(s.y)])).toEqual([['dc', 19, 0], ['dc', 19, 0]]);
  });
  it('줄인 뒤 단은 넓어진 간격을 그대로 준다', () => {
    const p = at('시작: 사슬 10코\n1단: 한길긴뜨기 2코 모아뜨기 5번\n2단: 한길긴뜨기 2코, 브이 1코, 한길긴뜨기 2코', 'flat');
    expect(p.sides.map((s) => Math.abs(Math.round(s.x)))).toEqual([38, 38]);
  });
  it('짧은뜨기 높이 단은 짧게', () => {
    expect(at('시작: 사슬 10코\n1단: 짧은뜨기 10코\n2단: 짧은뜨기 4코, 브이 1코, 짧은뜨기 5코', 'flat', 1).h).toBe(15);
  });
  it('원형: 기호가 선 방향으로 돌려 양옆에 하나씩, 기울기는 서로 반대', () => {
    const p = at('시작: 매직링\n1단: 한길긴뜨기 12코\n2단: 한길긴뜨기 5코, 브이 1코, 한길긴뜨기 6코', 'circle');
    expect(p.sides).toHaveLength(2);
    expect(Math.sign(p.sides[0].x)).toBe(-Math.sign(p.sides[1].x));
    expect(p.sides[0].y).toBeCloseTo(p.sides[1].y, 0);
  });
  it('아직 안 쓴 기호는 마지막 단 간격을 쓴다 (안쪽 단 때문에 좁아지지 않게)', () => {
    expect(at('시작: 매직링\n1단: 한길긴뜨기 12코\n2단: 한길긴뜨기 12코', 'circle').gap).toBeGreaterThan(30);
  });
  it('아직 안 쓴 기호 · 도식 없음', () => {
    expect(at('시작: 사슬 5코\n1단: 한길긴뜨기 5코', 'flat')).toEqual({ h: null, sides: [], gap: 19 });
    expect(placementOf(null, 'u_v')).toEqual({ h: null, sides: [], gap: 19 });
  });
});
