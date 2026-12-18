import { describe, expect, it } from 'vitest';
import { computeLayout } from './layout';
import { lookupAlias } from './stitches';
import { parsePattern, SAME_SPOT_HINT } from './parser';
import { validatePattern } from './validate';

const PRE = '시작: 사슬 12코\n1단: 짧은뜨기 12코 (12코)\n';
const OPTS = { shape: 'flat', join: 'joined' } as const;

describe('V뜨기', () => {
  it('«V뜨기 1» = 1자리 → 2코 + 사슬 공간 1', () => {
    const p = parsePattern(PRE + '2단: (V뜨기 1, 건너뛰기 1) x 6 (12코)');
    expect(p.warnings).toEqual([]);
    const r = validatePattern(p, OPTS).rounds[1];
    expect([r.stitches, r.consumed, r.chainSpaces, r.status]).toEqual([12, 12, 6, 'ok']);
  });

  it('이름은 하나만 (대소문자 · 띄어쓰기만 허용)', () => {
    expect(lookupAlias('V뜨기')).toBe('dc_v');
    expect(lookupAlias('v 뜨기')).toBe('dc_v');
    expect(lookupAlias('V자뜨기')).toBeNull();
  });

  it('다음 단은 V 두 다리 위에 1코씩', () => {
    const l = computeLayout(parsePattern(PRE + '2단: (V뜨기 1, 건너뛰기 1) x 6 (12코)\n3단: 짧은뜨기 12코 (12코)'), OPTS);
    expect(l.rounds[2].stitches).toHaveLength(12);
  });
});

describe('«같은 코에» 바른 표기 안내', () => {
  it('괄호 없이 적으면 주의 + 바른 표기', () => {
    const p = parsePattern(PRE + '2단: (같은 코에 한길긴뜨기 1, 사슬 1, 한길긴뜨기 1, 1코 건너뛰기) x 6');
    expect(p.warnings.map((w) => w.msg)).toContain(SAME_SPOT_HINT);
  });

  it('괄호로 묶으면 안내 없이 통과', () => {
    const p = parsePattern(PRE + '2단: (같은 코에 (한길긴뜨기 1, 사슬 1, 한길긴뜨기 1), 건너뛰기 1) x 6 (12코)');
    expect(p.warnings).toEqual([]);
    expect(validatePattern(p, OPTS).rounds[1].status).toBe('ok');
  });
});
