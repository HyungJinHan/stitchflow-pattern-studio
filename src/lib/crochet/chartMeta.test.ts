import { describe, expect, it } from 'vitest';
import { chartInfo, chartLegend, lastStitches, startLabel } from './chartMeta';
import { parsePattern } from './parser';
import { validatePattern } from './validate';

const text = '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)';

describe('chartMeta', () => {
  const parsed = parsePattern(text);
  const report = validatePattern(parsed, { shape: 'circle', join: 'joined' });

  it('정보 한 줄', () => {
    expect(lastStitches(report)).toBe(12);
    expect(chartInfo({ shape: 'circle', join: 'joined' }, report)).toBe('원형 · 빼뜨기 마무리 · 2단 · 마지막 단 12코');
    expect(chartInfo({ shape: 'circle', join: 'spiral' }, report)).toContain('나선뜨기');
    expect(chartInfo({ shape: 'flat', join: 'joined' }, report)).toContain('왕복뜨기');
  });

  it('범례', () => {
    expect(chartLegend({ shape: 'circle', join: 'joined' }, true)).toContain('빼뜨기(●)');
    expect(chartLegend({ shape: 'circle', join: 'joined' }, false)).toContain('빼뜨기로 닫음');
    expect(chartLegend({ shape: 'circle', join: 'spiral' }, true)).toContain('나선뜨기');
    expect(chartLegend({ shape: 'flat', join: 'joined' }, true)).toContain('뜨는 방향');
  });

  it('시작 표시', () => {
    expect(startLabel(parsed, { shape: 'circle', join: 'joined' })).toBe('매직링 시작');
    expect(startLabel(parsePattern('시작: 사슬 8코\n1단: 짧은뜨기 7'), { shape: 'oval', join: 'joined' })).toBe('기초 사슬 8코');
  });
});
