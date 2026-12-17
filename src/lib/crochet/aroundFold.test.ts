import { describe, expect, it } from 'vitest';
import { computeLayout, fromAtX, seamXAt } from './layout';
import type { LayoutOptions } from './layout';
import { parsePattern } from './parser';

// 둘레뜨기 가운데 생략 (문의 #127, 목업 2)
const BAG = '시작: 사슬 60코 원형코, 오른쪽에서 15코째부터\n1단: 기둥 사슬 3코, 한길긴뜨기 59코 (60코)\n2~20단: 한길긴뜨기 60코\n21단: 짧은뜨기 60코';
const lay = (text: string, o: Partial<LayoutOptions> = {}) =>
  computeLayout(parsePattern(text), { shape: 'flat', join: 'joined', flatDir: 'round', ...o });
const count = (l: ReturnType<typeof lay>) => l.rounds.map((r) => r.stitches.length);

describe('둘레뜨기 가운데 생략', () => {
  it('한 바퀴 24코 넘으면 기본으로 접는다 · 24코 이하는 모두 그린다', () => {
    expect(lay(BAG).around?.view).toBe('fold');
    expect(lay(BAG).fold).toBeDefined();
    const small = lay('시작: 사슬 22코 원형코, 오른쪽에서 15코째부터\n1단: 짧은뜨기 22코 (22코)');
    expect(small.around?.view).toBe('full');
    expect(small.fold).toBeUndefined();
  });

  it('기둥 양옆 3코씩: 단마다 6코 + 물결 하나(54코) — 모두 그리기는 60코', () => {
    const l = lay(BAG);
    expect(count(l)).toEqual([6, 6, 6]);
    expect(l.fold?.gaps.map((g) => g.count)).toEqual([54]);
    expect(l.fold?.bands).toHaveLength(4); // 1단 · 2~20 · 21 · 기초 사슬
    expect(l.foundation).toHaveLength(6);
    expect(count(lay(BAG, { aroundView: 'full' }))).toEqual([60, 60, 60]);
    expect(count(lay(BAG, { foldKeep: 5 }))).toEqual([10, 10, 10]);
  });

  it('첫 코는 기둥 왼쪽, 끝나는 코는 오른쪽 — 1단 직접 적은 기둥도 보인다', () => {
    const l = lay(BAG);
    const r1 = l.rounds[0];
    const seam = r1.seamHandle!.x;
    expect(r1.stitches.find((s) => s.s === 0)!.standing).toBe(3);
    expect(r1.stitches.find((s) => s.s === 0)!.x).toBeLessThan(seam);
    expect(r1.stitches.find((s) => s.s === 59)!.x).toBeGreaterThan(seam);
    // 2~20단 기둥 사슬 3코는 이음선 위
    expect(l.rounds[1].turning.every((c) => Math.abs(c.x - l.rounds[1].seamHandle!.x) < 0.01)).toBe(true);
  });

  it('한 단만 시작 자리가 다르면 그 근처를 모든 단에서 같이 그려 생략이 둘로 나뉜다', () => {
    const l = lay(BAG.replace('21단:', '21단 (40코째부터):'));
    expect(l.fold?.gaps.map((g) => g.count).sort((a, b) => a - b)).toEqual([19, 29]);
    expect(count(l)).toEqual([12, 12, 12]);
    // 같은 칸은 위아래 같은 x
    const xs = (r: number) => l.rounds[r].stitches.map((s) => Math.round(s.x * 10) / 10).sort((a, b) => a - b);
    expect(xs(0)).toEqual(xs(2));
  });

  it('1코째부터면 오른쪽 끝을 감싸는 생략 없이 양 끝을 그린다', () => {
    const l = lay(BAG.replace(', 오른쪽에서 15코째부터', ''));
    expect(l.fold?.gaps.map((g) => g.count)).toEqual([54]);
    expect(l.rounds[0].stitches.some((s) => s.s === 0)).toBe(true);
  });

  it('가운데에 다른 코 · 칠한 색이 있으면 그 칸은 접지 않는다', () => {
    const odd = lay(BAG.replace('21단: 짧은뜨기 60코', '21단: 짧은뜨기 30코, 긴뜨기 1코, 짧은뜨기 29코'));
    expect(odd.rounds[2].stitches.some((s) => s.sym !== 'sc')).toBe(true);
    const painted = lay(BAG, { colors: { '1-40': '#ff0000' } });
    expect(painted.rounds[1].stitches.some((s) => s.s === 40)).toBe(true);
    expect(painted.fold!.gaps.length).toBe(2);
  });

  it('끌기: 보이는 칸 경계로만 옮기고, 미리 보기 선도 접은 그림 x', () => {
    const l = lay(BAG);
    const a = l.around!;
    const x15 = seamXAt(15, a)!;
    expect(Math.abs(x15 - l.rounds[1].seamHandle!.x)).toBeLessThan(0.01);
    expect(fromAtX(x15 + 3, a)).toBe(15);
    expect(fromAtX(x15 + 20, a)).toBe(14);
    expect(seamXAt(40, a)).toBeNull();
  });

  it('늘리기로 한 바퀴가 기초 사슬보다 넓어지면 접지 않는다', () => {
    const l = lay('시작: 사슬 30코 원형코\n1단: 짧은뜨기 30코 (30코)\n2단: (짧은뜨기 4코, 늘리기) x 6 (36코)');
    expect(l.fold).toBeUndefined();
  });
});

describe('둘레뜨기 시작 예시', () => {
  it('«둘레뜨기 옆면» 은 처음부터 가운데 생략으로 보인다', async () => {
    const { PRESETS } = await import('./presets');
    const l = lay(PRESETS.flatRound.text);
    expect(l.around?.view).toBe('fold');
    expect(l.fold?.gaps.map((g) => g.count)).toEqual([34]);
  });
});
