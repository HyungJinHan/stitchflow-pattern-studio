import { describe, expect, it } from 'vitest';
import { computeLayout } from './layout';
import { parsePattern } from './parser';
import { alignRingStarts, applyPartPatch, ringModeOf, withRingStart } from './ringStart';
import { serializePattern } from './serialize';
import type { Part } from './types';

const part = (text: string, join: Part['join'], shape: Part['shape'] = 'circle'): Part => ({
  id: 'a',
  name: '머리',
  qty: 1,
  shape,
  join,
  text,
  colors: {},
});

describe('문의 #39 매직링 = 나선 · 원형뜨기 = 빼뜨기 마무리', () => {
  it('시작 줄에서 이음 방식을 읽는다', () => {
    expect(parsePattern('시작: 매직링').start).toEqual({ type: 'magic', chains: 0, ring: 'spiral' });
    expect(parsePattern('시작: 원형뜨기').start.ring).toBe('joined');
    expect(parsePattern('시작: 원형 뜨기').start.ring).toBe('joined');
    expect(parsePattern('시작: 매직링 (빼뜨기 마무리)').start.ring).toBe('joined');
    expect(parsePattern('시작: 원형뜨기 (나선)').start.ring).toBe('spiral');
    expect(parsePattern('1단: 매직링에 짧은뜨기 6코').start.ring).toBe('spiral');
    expect(parsePattern('시작: 사슬 8코').start.ring).toBeUndefined();
  });

  it('원형 모양에서만 시작 줄이 단 마무리를 정한다', () => {
    expect(ringModeOf(part('시작: 매직링', 'joined'))).toBe('spiral');
    expect(ringModeOf(part('시작: 매직링', 'joined', 'square'))).toBeNull();
    expect(ringModeOf(part('시작: 사슬 8코', 'joined'))).toBeNull();
  });

  it('시작 줄을 고치면 단 마무리가 따라가고, 단 마무리를 고르면 시작 줄을 바꿔 적는다', () => {
    const p = part('시작: 원형뜨기\n1단: 짧은뜨기 6코', 'joined');
    expect(applyPartPatch(p, { text: '시작: 매직링\n1단: 짧은뜨기 6코' }).join).toBe('spiral');
    const sp = applyPartPatch(p, { join: 'spiral' });
    expect(sp).toMatchObject({ join: 'spiral', text: '시작: 매직링\n1단: 짧은뜨기 6코' });
    expect(applyPartPatch(sp, { join: 'joined' }).text).toBe('시작: 원형뜨기\n1단: 짧은뜨기 6코');
    // 사각은 손대지 않는다
    const sq = part('시작: 매직링', 'joined', 'square');
    expect(applyPartPatch(sq, { join: 'spiral' }).text).toBe('시작: 매직링');
    // 시작 줄 없이 1단에 매직링 → 빼뜨기로 바꾸면 맨 앞에 시작 줄
    expect(withRingStart('1단: 매직링에 짧은뜨기 6코', 'joined')).toBe('시작: 원형뜨기\n1단: 매직링에 짧은뜨기 6코');
  });

  it('예전 작품(매직링 + 빼뜨기로 닫기)은 «시작: 원형뜨기» 로 맞춰 모양이 그대로다', () => {
    const old = { parts: [part('시작: 매직링\n1단: 짧은뜨기 6코', 'joined'), part('시작: 매직링', 'spiral')], activePartId: 'a' };
    const next = alignRingStarts(old);
    expect(next.parts[0]).toMatchObject({ join: 'joined', text: '시작: 원형뜨기\n1단: 짧은뜨기 6코' });
    expect(next.parts[1]).toBe(old.parts[1]);
    expect(alignRingStarts(next)).toBe(next);
  });

  it('도안에서 코를 고쳐도 시작 줄이 유지된다', () => {
    const parsed = parsePattern('시작: 원형뜨기\n1단: 짧은뜨기 6코');
    expect(serializePattern(parsed.start, parsed.rounds).split('\n')[0]).toBe('시작: 원형뜨기');
  });

  it('나선뜨기 원형은 달팽이처럼 코가 갈수록 바깥으로, 끝에 빼뜨기 하나', () => {
    const parsed = parsePattern('시작: 매직링\n1단: 짧은뜨기 6코\n2단: 늘리기 6번\n3단: 짧은뜨기 12코');
    const layout = computeLayout(parsed, { shape: 'circle', join: 'spiral' });
    const dist = (p: { x: number; y: number }) => Math.hypot(p.x, p.y);
    const r3 = layout.rounds[2].stitches;
    expect(dist(r3.at(-1)!)).toBeGreaterThan(dist(r3[0]) + 10);
    expect(layout.rounds.map((r) => !!r.tick)).toEqual([true, true, true]);
    expect(layout.rounds.map((r) => !!r.marker)).toEqual([true, false, false]);
    expect(layout.rounds.map((r) => !!r.slip)).toEqual([false, false, true]);
    expect(layout.seam).toBeNull();
    // 빼뜨기 마무리는 예전 그대로 동심 고리
    const ring = computeLayout(parsed, { shape: 'circle', join: 'joined' }).rounds[2].stitches;
    expect(Math.abs(dist(ring.at(-1)!) - dist(ring[0]))).toBeLessThan(2);
  });
});
