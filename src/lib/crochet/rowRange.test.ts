import { describe, expect, it } from 'vitest';
import { nextRoundLine } from './lineMarks';
import { parsePattern, ROUND_PREFIX_RE } from './parser';

describe('단 범위 적는 법', () => {
  for (const head of ['1~8단', '1-8단', '1단~8', '1단~8단', '1단 ~ 8단', '1단-8단']) {
    it(`${head}: 같은 단 8개로 읽는다`, () => {
      const p = parsePattern(`시작: 사슬 12코\n${head}: 기둥포함 한길긴뜨기 11코 (12코)`);
      expect(p.warnings).toEqual([]);
      expect(p.rounds.map((r) => r.expected)).toEqual(Array(8).fill(12));
    });
  }

  it('한 단짜리 줄은 그대로 읽는다', () => {
    expect(ROUND_PREFIX_RE.exec('3단: 짧은뜨기 6코')?.slice(1, 3)).toEqual(['3', undefined]);
    expect(ROUND_PREFIX_RE.exec('2단 (5코째부터): 짧은뜨기 6코')?.[3]).toContain('5코째부터');
  });

  it('「+ 다음 단」은 범위의 끝 다음 번호를 쓴다', () => {
    expect(nextRoundLine('시작: 사슬 12코\n1단~8: 한길긴뜨기 12코 (12코)', [2])).toBe('9단: 한길긴뜨기 12코 (12코)');
    expect(nextRoundLine('시작: 사슬 12코\n1단~8단: 한길긴뜨기 12코 (12코)', [2])).toBe('9단: 한길긴뜨기 12코 (12코)');
  });
});
