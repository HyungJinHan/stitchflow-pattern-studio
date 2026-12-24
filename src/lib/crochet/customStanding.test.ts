import { afterEach, describe, expect, it } from 'vitest';
import { setCustomLibrary } from './custom';
import { computeLayout } from './layout';
import { parsePattern } from './parser';
import type { CustomPart, CustomSymbol } from './types';

const part = (sym: CustomPart['sym'], x: number, n?: number): CustomPart => ({ sym, x, y: 0, scale: 1, rot: 0, ...(n ? { n } : {}) });
const make = (parts: CustomPart[], standing: boolean, produce = 1): CustomSymbol => ({ id: 'u_v', name: '기둥브이', short: '기둥브이', kind: 'parts', parts, consume: 1, produce, height: 3, group: '', ...(standing ? { standing: true } : {}) });
const TEXT = '시작: 매직링\n1단: 기둥브이 1코, 한길긴뜨기 11코\n2단: 기둥브이 1코, 한길긴뜨기 11코';
const draw = (s: CustomSymbol, text = TEXT, shape: 'circle' | 'square' = 'circle') => {
  setCustomLibrary([s]);
  return computeLayout(parsePattern(text), { shape, join: 'joined' });
};
/** 기호 안의 기둥 사슬이 도식에서 놓이는 가로 자리 (이음선 = 0) */
const postX = (st: { x: number; h: number; rot: number }, x: number) => st.x + ((x * st.h) / 18) * Math.cos((st.rot * Math.PI) / 180);
afterEach(() => setCustomLibrary([]));

describe('원형 · 기둥이 들어 있는 내 기호로 시작하는 단', () => {
  it.each([5, -5])('기둥 사슬(x=%i)이 12시 이음선에 선다', (x) => {
    const L = draw(make([part('fpdc', -x), part('ch', x, 3)], true));
    for (const r of L.rounds) {
      expect(r.turning).toHaveLength(0);
      expect(r.stitches[0].y).toBeLessThan(0);
      expect(Math.abs(postX(r.stitches[0], x))).toBeLessThan(2);
    }
  });
  it.each([9, -9, 3])('기둥 사슬(x=%i)은 이음선 위에 곧게 선다 (기호가 돌아도, 기울여 넣었어도)', (x) => {
    for (const shape of ['circle', 'square'] as const) {
      const L = draw(make([part('dc_v', -x), { ...part('ch', x, 3), rot: 12 }], true), TEXT, shape);
      for (const r of L.rounds) {
        const st = r.stitches[0];
        const t = (st.rot * Math.PI) / 180;
        const px = st.x + st.post!.x * Math.cos(t) - st.post!.y * Math.sin(t);
        const py = st.y + st.post!.x * Math.sin(t) + st.post!.y * Math.cos(t);
        // 사각은 이음선이 비스듬해서 좌표만 본다
        if (shape === 'circle') {
          expect(st.rot + st.post!.rot).toBeCloseTo(0, 5);
          expect(px).toBeCloseTo(0, 5);
        } else expect(Number.isFinite(px + py)).toBe(true);
        expect(r.stitches[1].post).toBeUndefined();
      }
    }
  });
  it('기둥 사슬 조각이 없으면 기호 가운데를 이음선에 둔다', () => {
    expect(Math.abs(draw(make([part('dc', 0)], true)).rounds[0].stitches[0].x)).toBeLessThan(0.01);
  });
  it('켜지 않은 기호는 예전 자리 그대로', () => {
    const r = draw(make([part('ch', 5, 3)], false)).rounds[0];
    expect(r.turning).toHaveLength(3);
    expect(Math.abs(r.stitches[0].x)).toBeGreaterThan(5);
  });
  it('나머지 코는 서로 고르게 떨어진다 (코를 늘리는 기호의 다음 단까지)', () => {
    const L = draw(make([part('fpdc', -5), part('ch', 5, 3)], true, 2), '시작: 매직링\n1단: 기둥브이 1코, 한길긴뜨기 11코\n2단: 한길긴뜨기 13코\n3단: 기둥브이 1코, 한길긴뜨기 12코');
    for (const r of L.rounds) {
      const g = r.stitches.slice(2).map((s, i) => Math.hypot(s.x - r.stitches[i + 1].x, s.y - r.stitches[i + 1].y));
      expect(Math.max(...g) / Math.min(...g)).toBeLessThan(1.6);
    }
  });
  it('사각 모티브에서도 좌표가 유한하다', () => {
    for (const r of draw(make([part('ch', 5, 3)], true), TEXT, 'square').rounds) for (const s of r.stitches) expect(Number.isFinite(s.x + s.y)).toBe(true);
  });
});
