import { describe, expect, it } from 'vitest';
import { compactLines } from './compact';
import { layoutPart } from './layout';
import { notationHint, parsePattern } from './parser';
import { validatePattern } from './validate';

const FLAT = { shape: 'flat', join: 'joined' } as const;
const SR = '시작: 사슬 10코\n1단: 짧은뜨기 10코 (10코)\n2단: 짧은뜨기 6코, 4코 남기고 돌아서기 (6코)\n3단: 짧은뜨기 6코 (6코)\n4단: 짧은뜨기 10코 (10코)';

describe('단 중간에서 돌아오기 «N코 남기고 돌아서기»', () => {
  it('남긴 코는 이전 단 코로 세고 그 단 콧수에는 넣지 않는다', () => {
    const p = parsePattern(SR);
    expect(p.warnings).toEqual([]);
    expect(p.rounds[1]).toMatchObject({ leave: 4 });
    const rep = validatePattern(p, FLAT);
    expect(rep.rounds.map((r) => [r.stitches, r.status])).toEqual([
      [10, 'ok'],
      [6, 'ok'],
      [6, 'ok'],
      [10, 'ok'],
    ]);
  });

  it('뜬 코 + 남긴 코가 이전 단과 다르면 알려 준다', () => {
    const over = validatePattern(parsePattern(SR.replace('4코 남기고', '5코 남기고')), FLAT);
    expect(over.rounds[1]).toMatchObject({ status: 'error' });
    expect(over.rounds[1].messages[0]).toContain('1코 초과');
    const under = validatePattern(parsePattern(SR.replace('4코 남기고', '3코 남기고')), FLAT);
    expect(under.rounds[1]).toMatchObject({ status: 'warn' });
  });

  it('남겨 둔 코보다 더 뜨면 오류, 남긴 쪽과 반대로 가는 단은 이어 뜰 수 없다', () => {
    expect(validatePattern(parsePattern(SR.replace('4단: 짧은뜨기 10코 (10코)', '4단: 짧은뜨기 11코 (11코)')), FLAT).rounds[3].messages[0]).toContain('남겨 둔 4코');
    // 3단(반대쪽으로 가는 단)은 남긴 4코에 닿지 않는다
    const back = validatePattern(parsePattern(SR.replace('3단: 짧은뜨기 6코 (6코)', '3단: 짧은뜨기 10코 (10코)')), FLAT);
    expect(back.rounds[2].status).toBe('error');
  });

  it('왕복이 아니면 콧수만 세고 그림에 안 나온다고 알려 준다', () => {
    const rep = validatePattern(parsePattern(SR), { shape: 'flat', join: 'joined', flatDir: 'oneway' });
    expect(rep.rounds[1].messages.join()).toContain('«왕복» 에서만');
    // 콧수는 그대로 센다: 남겨 둔 4코까지 이어 뜬 4단은 오류가 아니다 (12-18 형진님 확인)
    for (const o of [{ shape: 'flat', join: 'joined', flatDir: 'oneway' }, { shape: 'flat', join: 'joined', flatDir: 'round' }, { shape: 'circle', join: 'joined' }] as const) {
      const r = validatePattern(parsePattern(SR), o);
      expect(r.rounds[3].status, JSON.stringify(o)).toBe('ok');
    }
  });

  it('왕복 그림: 남긴 자리는 비우고, 4단은 남긴 4코까지 이어 뜬다', () => {
    const L = layoutPart(parsePattern(SR), FLAT);
    const xs = L.rounds.map((r) => r.stitches.map((s) => Math.round(s.x)));
    expect(xs[1]).toEqual(xs[0].slice(4).reverse());
    expect(xs[2]).toEqual(xs[0].slice(4));
    expect(xs[3]).toEqual([...xs[0]].reverse());
  });

  it('줄여 쓰기 · 다시 쓰기에서 남긴 코를 잃지 않는다', () => {
    expect(compactLines(SR).join('\n')).toContain('4코 남기고 돌아서기');
  });

  it('정해 둔 표기와 비슷한 말은 바른 표기를 알려 준다', () => {
    const p = parsePattern('시작: 사슬 10코\n1단: 짧은뜨기 10코 (10코)\n2단: 짧은뜨기 6코, 4코 놔두고 턴');
    expect(p.warnings[0].msg).toContain('4코 남기고 돌아서기');
    expect(notationHint('빼뜨기 2번 하고 옮겨서')).toContain('빼뜨기 2코로 이동');
    expect(notationHint('귀여운 코')).toBeNull();
  });
});
