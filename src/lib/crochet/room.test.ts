import { afterEach, describe, expect, it } from 'vitest';
import { setCustomLibrary } from './custom';
import { computeLayout, type LayoutOptions } from './layout';
import { tightness } from './layout/room';
import { parsePattern } from './parser';
import type { CustomPart, CustomSymbol } from './types';

const part = (sym: CustomPart['sym'], x: number, rot = 0, n?: number): CustomPart => ({ sym, x, y: 0, scale: 1, rot, ...(n ? { n } : {}) });
const make = (id: `u_${string}`, short: string, parts: CustomPart[], more: Partial<CustomSymbol> = {}): CustomSymbol => ({ id, name: short, short, kind: 'parts', parts, consume: 1, produce: 1, height: 3, group: '', ...more });
const wide = make('u_v', '앞걸브이', [part('fpdc', -5, -15), part('ch', 6, 15, 3)]);
const slim = make('u_n', '좁은기호', [part('dc', 0)]);
const fan = make('u_w', '넓은부채', [part('dc', -11, -25), part('dc', 0), part('dc', 11, 25)], { produce: 3 });
const draw = (text: string, opts: Partial<LayoutOptions>, lib = [wide, slim, fan]) => {
  setCustomLibrary(lib);
  return computeLayout(parsePattern(text), { shape: 'flat', join: 'joined', ...opts });
};
const F = '시작: 사슬 12코\n1단: 한길긴뜨기 12코\n';
const R = '시작: 매직링\n1단: 한길긴뜨기 12코\n';
const gapOf = (L: ReturnType<typeof draw>, r: number) => Math.abs(L.rounds[r].stitches[1].x - L.rounds[r].stitches[0].x);
afterEach(() => setCustomLibrary([]));

describe('넓은 내 기호에 자리 내주기', () => {
  it.each<[string, string, Partial<LayoutOptions>]>([
    ['평면 하나', `${F}2단: 한길긴뜨기 5코, 앞걸브이 1코, 한길긴뜨기 6코`, {}],
    ['평면 나란히', `${F}2단: 앞걸브이 12코`, {}],
    ['평면 부채', `${F}2단: 한길긴뜨기 5코, 넓은부채 1코, 한길긴뜨기 6코`, {}],
    ['편도', `${F}2단: 한길긴뜨기 5코, 앞걸브이 1코, 한길긴뜨기 6코`, { flatDir: 'oneway' }],
    ['둘레뜨기 펼친 그림', `${F}2단: (앞걸브이 1코, 한길긴뜨기 2코) x 4`, { flatDir: 'round' }],
    ['원형', '시작: 매직링\n1단: 앞걸브이 12코\n2단: 앞걸브이 12코', { shape: 'circle' }],
    ['사각', '시작: 매직링\n1단: (한길긴뜨기 3코, 사슬 2코) x 4\n2단: (앞걸브이 1코, 한길긴뜨기 2코, 사슬 2코) x 4', { shape: 'square' }],
    ['타원', '시작: 사슬 6코\n1단: 한길긴뜨기 14코\n2단: (앞걸브이 1코, 한길긴뜨기 1코) x 7', { shape: 'oval' }],
  ])('%s: 옆 코와 닿지 않는다', (_, text, opts) => {
    // 선 굵기가 1.7 이라 이보다 멀면 닿지 않는다
    expect(Math.min(...tightness(draw(text, opts)))).toBeGreaterThan(1.8);
  });
  it('평면은 전체가 같이 넓어져 위아래 줄이 맞는다', () => {
    const L = draw(`${F}2단: 한길긴뜨기 5코, 앞걸브이 1코, 한길긴뜨기 6코`, {});
    expect(gapOf(L, 0)).toBeGreaterThan(19);
    const xs = (r: number) => L.rounds[r].stitches.map((s) => s.x).sort((a, b) => a - b);
    xs(0).forEach((x, i) => expect(xs(1)[i]).toBeCloseTo(x, 5));
  });
  it('안 겹치면 그대로 둔다: 앱 기호만 · 좁은 기호', () => {
    expect(gapOf(draw(`${F}2단: 한길긴뜨기 12코`, {}), 1)).toBeCloseTo(19, 5);
    expect(gapOf(draw(`${F}2단: 한길긴뜨기 5코, 좁은기호 1코, 한길긴뜨기 6코`, {}), 1)).toBeCloseTo(19, 5);
    const plain = draw(`${R}2단: 한길긴뜨기 12코`, { shape: 'circle' });
    const one = draw(`${R}2단: 한길긴뜨기 5코, 좁은기호 1코, 한길긴뜨기 6코`, { shape: 'circle' });
    expect(one.viewBox).toEqual(plain.viewBox);
  });
  it('다리가 옆 코를 건너뛰어 엇갈리지 않는다', () => {
    const skip = make('u_s', '건너뜀', [part('dc', -15), part('dc', 15)]);
    const L = draw(`${F}2단: 한길긴뜨기 5코, 건너뜀 1코, 한길긴뜨기 6코`, {}, [skip]);
    expect(gapOf(L, 0)).toBeGreaterThan(27.5);
  });
  it('2.5배까지만 넓힌다', () => {
    const huge = make('u_h', '아주넓은', [part('dc', -40), part('dc', 40)]);
    expect(gapOf(draw(`${F}2단: 아주넓은 12코`, {}, [huge]), 0)).toBeCloseTo(47.5, 5);
  });
});
