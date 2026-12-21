import { describe, expect, it } from 'vitest';
import { autoRounds, canMake, maxRounds, type AutoOptions } from './autoRounds';
import { parsePattern } from './parser';
import { validatePattern } from './validate';

const PRE = ['시작: 매직링', '1단: 짧은뜨기 6코 (6코)', '2단: 늘리기 6번 (12코)', '3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)', '4단: (짧은뜨기 2, 늘리기 1) x 6 (24코)'];
const base: AutoOptions = { kind: 'inc', from: 24, startNo: 5, per: 6, rounds: 4, base: 'sc', stagger: true };

const check = (lines: string[]) => {
  const p = parsePattern([...PRE, ...lines].join('\n'));
  expect(p.warnings, lines.join('\n')).toEqual([]);
  return validatePattern(p, { shape: 'circle', join: 'joined' });
};

describe('늘림 · 줄임 단 자동 만들기', () => {
  it('목업 예시: 24코에서 6코씩 4단 · 엇갈리기', () => {
    const r = autoRounds(base);
    expect(r.map((x) => x.line)).toEqual([
      '5단: (짧은뜨기 3, 늘리기 1) x 6 (30코)',
      '6단: 짧은뜨기 2, 늘리기 1, (짧은뜨기 4, 늘리기 1) x 5, 짧은뜨기 2 (36코)',
      '7단: (짧은뜨기 5, 늘리기 1) x 6 (42코)',
      '8단: 짧은뜨기 3, 늘리기 1, (짧은뜨기 6, 늘리기 1) x 5, 짧은뜨기 3 (48코)',
    ]);
  });

  it('만든 줄은 콧수 확인을 모두 통과한다 (늘림 · 줄임 · 나누어떨어지지 않는 수 · 뜨기 종류)', () => {
    const cases: Partial<AutoOptions>[] = [
      {},
      { stagger: false },
      { per: 5 },
      { per: 7, rounds: 3 },
      { base: 'dc' },
      { base: 'hdc', per: 8 },
      { kind: 'dec', per: 6, rounds: 3 },
      { kind: 'dec', per: 5, rounds: 2 },
      { kind: 'dec', per: 12, rounds: 1 },
      { per: 24, rounds: 1 },
    ];
    for (const c of cases) {
      const r = autoRounds({ ...base, ...c });
      expect(r.length).toBeGreaterThan(0);
      const rep = check(r.map((x) => x.line));
      for (const [i, x] of r.entries()) {
        const round = rep.rounds[PRE.length - 1 + i];
        expect(round.status, x.line).toBe('ok');
        expect(round.stitches, x.line).toBe(x.count);
      }
    }
  });

  it('줄일 자리가 모자라면 그 단에서 멈춘다', () => {
    expect(canMake('dec', 12, 6)).toBe(true);
    expect(canMake('dec', 11, 6)).toBe(false);
    expect(maxRounds('dec', 24, 6)).toBe(3);
    expect(autoRounds({ ...base, kind: 'dec', rounds: 9 }).at(-1)!.count).toBe(6);
    expect(canMake('inc', 5, 6)).toBe(false);
  });
});
