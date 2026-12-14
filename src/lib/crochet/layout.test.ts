import { describe, expect, it } from 'vitest';
import { computeLayout } from './layout';
import { parsePattern } from './parser';

const circle = '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)';

describe('computeLayout - 원형', () => {
  const layout = computeLayout(parsePattern(circle), { shape: 'circle', join: 'joined' });

  it('모든 좌표가 유한하다', () => {
    for (const r of layout.rounds) for (const s of r.stitches) {
      expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
    }
  });

  it('기둥 사슬은 단 높이만큼 12시 이음선(x=0) 위에 세로로 선다', () => {
    for (const r of layout.rounds) {
      expect(r.turning).toHaveLength(1);
      for (const c of r.turning) {
        expect(Math.abs(c.x)).toBeLessThan(0.01);
        expect(c.y).toBeLessThan(0);
      }
    }
  });

  it('바깥 단으로 갈수록 기둥 사슬이 위로 올라간다', () => {
    const ys = layout.rounds.map((r) => r.turning[0].y);
    expect(ys[1]).toBeLessThan(ys[0]);
    expect(ys[2]).toBeLessThan(ys[1]);
  });

  it('모든 단이 빼뜨기로 닫힌다', () => {
    expect(layout.rounds.every((r) => r.slip !== null)).toBe(true);
  });

  it('빼뜨기는 단이 커져도 맨 위 기둥 사슬 바로 옆에 붙는다 (이슈 #7)', () => {
    for (const r of layout.rounds) {
      const top = r.turning.at(-1)!;
      const dist = Math.hypot(r.slip!.x - top.x, r.slip!.y - top.y);
      expect(dist).toBeLessThan(12);
      expect(r.slip!.x).toBeGreaterThan(0); // 이음선 오른쪽(마지막 코 쪽), 단 번호는 왼쪽
      expect(r.label.x).toBeLessThan(0);
    }
  });

  it('2단의 늘리기는 1단 각 코와 같은 방향(각도)에 놓인다', () => {
    const angle = (s: { x: number; y: number }) => Math.atan2(s.y, s.x);
    layout.rounds[0].stitches.forEach((p, i) => {
      expect(angle(layout.rounds[1].stitches[i])).toBeCloseTo(angle(p), 5);
    });
  });

  it('첫 코는 이음선 왼쪽(반시계 방향)에서 시작한다', () => {
    expect(layout.rounds[0].stitches[0].x).toBeLessThan(0);
  });
});

describe('computeLayout - 나선뜨기', () => {
  it('기둥 사슬과 빼뜨기 없이 단 시작 표시만 한다', () => {
    const l = computeLayout(parsePattern(circle), { shape: 'circle', join: 'spiral' });
    expect(l.rounds.every((r) => r.turning.length === 0 && r.slip === null && r.marker)).toBe(true);
  });
});

describe('computeLayout - 평면', () => {
  const l = computeLayout(parsePattern('시작: 사슬 6코\n짧은뜨기 6코\n짧은뜨기 6코\n한길긴뜨기 6코'), {
    shape: 'flat',
    join: 'joined',
  });

  it('홀수 단은 오른쪽, 짝수 단은 왼쪽에 기둥 사슬', () => {
    const mid = l.foundation.reduce((n, c) => n + c.x, 0) / l.foundation.length;
    expect(l.rounds[0].turning[0].x).toBeGreaterThan(mid);
    expect(l.rounds[1].turning[0].x).toBeLessThan(mid);
    expect(l.rounds[2].turning).toHaveLength(3);
  });

  it('홀수 단 첫 코는 오른쪽 끝, 짝수 단 첫 코는 왼쪽 끝', () => {
    const r1 = l.rounds[0].stitches;
    const r2 = l.rounds[1].stitches;
    expect(r1[0].x).toBeGreaterThan(r1[r1.length - 1].x);
    expect(r2[0].x).toBeLessThan(r2[r2.length - 1].x);
    // 2단 첫 코는 1단 마지막 코 위
    expect(r2[0].x).toBeCloseTo(r1[r1.length - 1].x, 5);
  });

  it('평면에는 빼뜨기 마무리가 없다', () => {
    expect(l.rounds.every((r) => r.slip === null)).toBe(true);
  });
});

describe('computeLayout - 타원형', () => {
  it('기초 사슬을 가로로 놓고 그 둘레를 돈다', () => {
    const l = computeLayout(
      parsePattern('시작: 사슬 6코\n1단: 늘리기 1, 짧은뜨기 4, 3코 늘리기 1, 짧은뜨기 4, 늘리기 1 (16코)'),
      { shape: 'oval', join: 'joined' },
    );
    expect(l.foundation).toHaveLength(6);
    expect(new Set(l.foundation.map((c) => c.y)).size).toBe(1);
    const ys = l.rounds[0].stitches.map((s) => s.y);
    expect(Math.min(...ys)).toBeLessThan(0);
    expect(Math.max(...ys)).toBeGreaterThan(0);
  });
});
