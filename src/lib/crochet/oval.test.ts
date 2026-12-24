import { describe, expect, it } from 'vitest';
import { computeLayout } from './layout';
import { parsePattern } from './parser';
import { RoundedRectTrack } from './track';

const oval = (text: string, join: 'joined' | 'spiral' = 'joined') => computeLayout(parsePattern(text), { shape: 'oval', join });
const TEXT = '시작: 사슬 8코\n1단: 한길긴뜨기 22코\n2단: 한길긴뜨기 28코\n3단: 한길긴뜨기 34코';

describe('타원: 코가 한 바퀴에 고르게 퍼진다', () => {
  it('바깥 단에서도 곧은 쪽에 몰리지 않는다', () => {
    for (const r of oval(TEXT).rounds) {
      const g = r.stitches.slice(1).map((s, i) => Math.hypot(s.x - r.stitches[i].x, s.y - r.stitches[i].y));
      expect(Math.min(...g)).toBeGreaterThan(10);
      expect(Math.max(...g) / Math.min(...g)).toBeLessThan(1.7);
    }
  });
  it('기둥 사슬은 단마다 한 줄로 서고, 빼뜨기는 그 바로 옆에 붙는다', () => {
    const xs = oval(TEXT).rounds.flatMap((r) => r.turning.map((c) => c.x));
    for (const x of xs) expect(x).toBeCloseTo(xs[0], 5);
    for (const r of oval(TEXT).rounds) expect(Math.hypot(r.slip!.x - xs[0], r.slip!.y - r.turning[2].y)).toBeLessThan(13);
  });
  it('빼뜨기로 옮긴 단도 기둥 사슬이 휘지 않는다', () => {
    const t = oval('시작: 사슬 8코\n1단: 한길긴뜨기 22코\n2단: 빼뜨기 3코로 이동, 한길긴뜨기 28코').rounds[1].turning;
    const cross = (t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[1].y - t[0].y) * (t[2].x - t[0].x);
    expect(cross).toBeCloseTo(0, 5);
  });
  it('u 변환: 갔다가 돌아오면 제자리이고 방향이 같다', () => {
    const t = new RoundedRectTrack(50, 7, 7, 'topRight', true);
    for (const u of [0, 0.1, 0.33, 0.5, 0.77, 0.99]) {
      expect(t.convert(t.convert(u, 5, 80), 80, 5)).toBeCloseTo(u, 6);
      const [a, b] = [t.at(u, 5), t.at(t.convert(u, 5, 80), 80)];
      expect(b.nx).toBeCloseTo(a.nx, 6);
      expect(b.ny).toBeCloseTo(a.ny, 6);
    }
  });
  it('나선 타원 · 짧은 사슬에서도 좌표가 유한하다', () => {
    for (const c of [1, 2, 5]) for (const r of oval(`시작: 사슬 ${c}코\n1단: 짧은뜨기 10코\n2단: 짧은뜨기 14코`, 'spiral').rounds) for (const s of r.stitches) expect(Number.isFinite(s.x + s.y)).toBe(true);
  });
});
