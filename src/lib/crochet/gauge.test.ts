import { describe, expect, it } from 'vitest';
import { estimateSize, parseGauge } from './gauge';
import { parsePattern } from './parser';
import { validatePattern } from './validate';
import type { FlatDir, Shape } from './types';

const size = (gauge: string, text: string, shape: Shape = 'circle', flatDir?: FlatDir) => {
  const p = parsePattern(text);
  const r = validatePattern(p, { shape, join: 'spiral', flatDir });
  return estimateSize(parseGauge(gauge)!, p, r, { shape, flatDir });
};
const circle = (n: number) =>
  ['시작: 매직링', ...Array.from({ length: n }, (_, i) => (i === 0 ? '1단: 짧은뜨기 6코' : `${i + 1}단: (짧은뜨기 ${i - 1}, 늘리기 1) x 6`.replace('짧은뜨기 0, ', '')))].join('\n');

describe('게이지 읽기', () => {
  it('여러 표기', () => {
    expect(parseGauge('20코 22단')).toMatchObject({ sts: 20, rows: 22, per: 10, base: 1 });
    expect(parseGauge('20/22')).toMatchObject({ sts: 20, rows: 22 });
    expect(parseGauge('5cm에 10코 11단')).toMatchObject({ sts: 10, rows: 11, per: 5 });
    expect(parseGauge('20 sts 22 rows')).toMatchObject({ sts: 20, rows: 22 });
    expect(parseGauge('20코 10단 (한길긴뜨기)')).toMatchObject({ base: 3, baseName: '한길긴뜨기' });
    expect(parseGauge('밀크코튼')).toBeNull();
    expect(parseGauge('')).toBeNull();
  });
});

describe('크기 짐작', () => {
  it('원형 12단 → 지름 약 11cm · 둘레로 재도 비슷', () => {
    const s = size('20코 22단', circle(12))!;
    expect(s.kind).toBe('circle');
    expect(s.main).toBe('지름 약 11cm');
    expect(s.warn).toBeUndefined();
    expect(s.reverse(10)?.rounds).toBe(11);
  });

  it('한길긴뜨기 원은 단 높이를 2배로 셈 · 물결 경고 없음', () => {
    const t = ['시작: 매직링', '1단: 한길긴뜨기 12코', '2단: 한길긴뜨기 늘리기 12번', '3단: (한길긴뜨기 1, 한길긴뜨기 늘리기 1) x 12', '4단: (한길긴뜨기 2, 한길긴뜨기 늘리기 1) x 12'].join('\n');
    const s = size('20코 22단', t)!;
    expect(s.main).toBe('지름 약 7.5cm');
    expect(s.warn).toBeUndefined();
    expect(s.notes.join(' ')).toContain('2배');
  });

  it('늘리기를 너무 많이 하면 물결 경고', () => {
    const t = ['시작: 매직링', '1단: 짧은뜨기 6코', '2단: 늘리기 6번', '3단: 늘리기 12번', '4단: 늘리기 24번'].join('\n');
    expect(size('20코 22단', t)!.warn).toContain('물결');
  });

  it('늘렸다 줄이면 인형 (가장 넓은 둘레 · 높이)', () => {
    const t = circle(6) + '\n7~10단: 짧은뜨기 36코\n11단: (짧은뜨기 4, 줄이기 1) x 6\n12단: (짧은뜨기 3, 줄이기 1) x 6';
    const s = size('20코 22단', t)!;
    expect(s.kind).toBe('doll');
    expect(s.main).toBe('가장 넓은 둘레 약 18cm · 높이 약 5.5cm');
  });

  it('바닥 뒤 옆면이면 바닥 지름 · 높이', () => {
    const s = size('20코 22단', circle(6) + '\n7~16단: 짧은뜨기 36코')!;
    expect(s.kind).toBe('bowl');
    expect(s.main).toBe('바닥 지름 약 5.5cm · 높이 약 4.5cm');
  });

  it('평면 40코 44단 → 약 20 × 20cm', () => {
    const s = size('20코 22단', '시작: 사슬 41코\n1~44단: 짧은뜨기 40코', 'flat', 'turn')!;
    expect(s.main).toBe('약 20 × 20cm');
    expect(s.reverse(10)?.rounds).toBe(22);
  });

  it('둘레뜨기 60코 33단 → 둘레 약 30cm · 높이 15cm', () => {
    const s = size('20코 22단', '시작: 사슬 60코 원형코\n1~33단: 짧은뜨기 60코', 'flat', 'round')!;
    expect(s.main).toBe('둘레 약 30cm · 높이 약 15cm');
  });
});
