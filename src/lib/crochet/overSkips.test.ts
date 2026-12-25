import { describe, expect, it } from 'vitest';
import { computeLayout, type LayoutOptions } from './layout';
import { parsePattern } from './parser';

// 조개뜨기 윗단: 조개가 건너뛴 칸까지 써서 고르게 선다
const SH = '2코 건너뛰기, 조개뜨기 1번, 2코 건너뛰기';
const WAVE = `시작: 사슬 21코
1단: 한길긴뜨기 3코 늘려뜨기 1번, 2코 건너뛰기, 짧은뜨기 5코, ${SH}, 짧은뜨기 5코, 2코 건너뛰기, 한길긴뜨기 3코 늘려뜨기 1번
2단: 짧은뜨기 21코
3단: 짧은뜨기 3코, ${SH}, 짧은뜨기 5코, ${SH}, 짧은뜨기 3코
4단: 짧은뜨기 21코`;
const gaps = (text: string, r: number, opts: Partial<LayoutOptions> = {}) => {
  const s = computeLayout(parsePattern(text), { shape: 'flat', join: 'joined', ...opts }).rounds[r].stitches;
  return s.slice(1).map((q, i) => Math.hypot(q.x - s[i].x, q.y - s[i].y));
};

describe('건너뛴 칸 위의 코', () => {
  it.each<Partial<LayoutOptions>>([{}, { flatDir: 'oneway' }])('물결무늬 도안: 조개 윗단이 한 칸에 하나씩 선다 %j', (opts) => {
    for (const r of [1, 3]) for (const d of gaps(WAVE, r, opts)) expect(d).toBeCloseTo(19, 5);
  });
  it('조개끼리 건너뛴 칸을 나눠 쓴다', () => {
    const t = '시작: 사슬 15코\n1단: (2코 건너뛰기, 조개뜨기 1번, 2코 건너뛰기) x 3\n2단: 짧은뜨기 15코';
    for (const d of gaps(t, 1)) expect(d).toBeCloseTo(19, 5);
    for (const d of gaps(t, 1, { flatDir: 'round' })) expect(d).toBeCloseTo(24, 5);
  });
  it('그냥 건너뛴 칸은 비워 둔다', () => {
    expect(Math.max(...gaps('시작: 사슬 8코\n1단: 짧은뜨기 3코, 2코 건너뛰기, 짧은뜨기 3코\n2단: 짧은뜨기 6코', 1))).toBeCloseTo(57, 5);
  });
  it('원형: 조개 윗단이 뭉치지 않는다', () => {
    const d = gaps('시작: 매직링\n1단: 한길긴뜨기 24코\n2단: (조개뜨기 1번, 3코 건너뛰기) x 6\n3단: 짧은뜨기 30코', 2, { shape: 'circle' });
    expect(Math.min(...d)).toBeGreaterThan(10);
  });
});
