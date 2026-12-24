import { describe, expect, it } from 'vitest';
import { autoFit as fit, type InkOf } from './custom';
import type { CustomPart } from './types';

// 세로 막대 + 윗 가로선 (한길긴뜨기 어림)
const ink: InkOf = () => [{ x: 0, y: 9 }, { x: 0, y: -9 }, { x: -2.7, y: -9 }, { x: 2.7, y: -9 }];
const at = (x: number, rot = 0): CustomPart => ({ sym: 'dc', x, y: 0, scale: 1, rot });
const half = 0.46;
const autoFit = (...a: Parameters<typeof fit>) => fit(...a) ?? [];
const spanX = (ps: CustomPart[]) => {
  const xs = ps.flatMap((p) => ink(p).map((q) => {
    const r = (p.rot * Math.PI) / 180;
    return p.x + (q.x * Math.cos(r) - q.y * Math.sin(r)) * p.scale;
  }));
  return Math.max(...xs) - Math.min(...xs) + half * 2;
};

describe('자동 맞춤', () => {
  const cable = [at(-6, 30), at(-1, 30), at(1, -30), at(6, -30)];

  it('두 방식 모두 폭에 맞춘다', () => {
    for (const lean of [false, true]) expect(Math.abs(spanX(autoFit(cable, ink, 40, 9.5, half, lean)) - 40)).toBeLessThan(0.8);
  });
  it('안 A 는 기울기와 크기를 지킨다', () => {
    expect(autoFit(cable, ink, 40, 9.5, half).map((p) => [p.rot, p.scale])).toEqual([[30, 1], [30, 1], [-30, 1], [-30, 1]]);
  });
  it('안 B 는 좌우 대칭과 순서를 지킨다', () => {
    const out = autoFit(cable, ink, 40, 9.5, half, true);
    expect(out[0].rot).toBe(-out[3].rot);
    expect(out[0].rot).toBeGreaterThan(30);
    expect(out.map((p) => p.x)).toEqual([...out.map((p) => p.x)].sort((a, b) => a - b));
  });
  it('크기를 줄이지 않는다: 곧은 조각은 사이만 좁히고, 안 들어가면 그만둔다', () => {
    expect(autoFit([at(-7), at(7)], ink, 13.5, 9.5, half).map((p) => p.scale)).toEqual([1, 1]);
    expect(fit([at(-7), at(7)], ink, 9, 9.5, half)).toBeNull();
  });
  it('조각 하나는 가운데 · 바닥에 놓는다', () => {
    expect(autoFit([at(4)], ink, 9, 9.5, half)[0]).toMatchObject({ x: 0, scale: 1 });
    expect(autoFit([], ink, 9, 9.5, half)).toEqual([]);
  });
  // V: 아래에서 만나고 위에서 벌어진다
  const foot = (p: CustomPart) => p.x - Math.sin((p.rot * Math.PI) / 180) * 9 * p.scale;
  const head = (p: CustomPart) => p.x + Math.sin((p.rot * Math.PI) / 180) * 9 * p.scale;
  const v = [at(-5, -30), at(5, 30)];
  it('안 B: V 는 좁은 자리에서도 V 로 남는다 (X 가 되지 않는다)', () => {
    for (const w of [8.7, 11, 14, 19, 30]) {
      const [l, r] = autoFit(v, ink, w, 9.5, half, true, 2.7);
      expect(foot(l)).toBeLessThanOrEqual(foot(r) + 0.3);
      expect(head(r) - head(l)).toBeGreaterThan(1);
      expect(l.rot).toBeLessThan(0);
      expect(r.rot).toBeGreaterThan(0);
      // 높이는 그대로
      expect(Math.cos((r.rot * Math.PI) / 180) * r.scale).toBeCloseTo(Math.cos(Math.PI / 6), 1);
    }
  });
  it('안 A: 기울인 조각은 좁히지 않는다 (V → X 막기)', () => {
    expect(fit(v, ink, 8.7, 9.5, half, false, 2.7)).toBeNull();
  });
});
