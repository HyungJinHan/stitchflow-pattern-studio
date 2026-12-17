import { describe, expect, it } from 'vitest';
import { insertSeparator } from '@/lib/client/patternInsert';
import { memoLines, parsePattern, symbolSegments } from './parser';
import { validatePattern } from './validate';

const syms = (line: string) => parsePattern(`시작: 매직링\n1단: ${line}`).rounds[0]?.tokens.map((t) => t.sym + (t.loop ? `:${t.loop}` : ''));

describe('문의 #40 기호로 적기', () => {
  it('기호 · 영문자로 적어도 읽는다', () => {
    expect(syms('× 6')).toEqual(Array(6).fill('sc'));
    expect(syms('X 2, x 1')).toEqual(['sc', 'sc', 'sc']);
    expect(syms('V 1, ∨ 1, v 1')).toEqual(['inc', 'inc', 'inc']);
    expect(syms('∧ 1, A 1, Λ 1')).toEqual(['dec', 'dec', 'dec']);
    expect(syms('T 1, Ŧ 1, F 1, W 1')).toEqual(['hdc', 'dc', 'dc', 'inc3']);
    expect(syms('○ 2, O 1, ● 1')).toEqual(['ch', 'ch', 'ch', 'sl']);
    expect(syms('뒷이랑 × 2')).toEqual(['sc:back', 'sc:back']);
    expect(syms('×6')).toEqual(Array(6).fill('sc'));
  });

  it('반복 · 곱하기의 x 는 기호로 보지 않는다', () => {
    expect(syms('(× 1, V 1) x 6')).toHaveLength(12);
    expect(syms('(짧은뜨기 1, 늘리기 1) X 3')).toEqual(['sc', 'inc', 'sc', 'inc', 'sc', 'inc']);
    expect(syms('짧은뜨기 x 6')).toEqual(Array(6).fill('sc'));
    // 숫자 뒤 «x 2» 는 짧은뜨기 2코가 아니다 (예전처럼 해석 못 한 부분으로 알린다)
    const p = parsePattern('시작: 매직링\n1단: 짧은뜨기 6코 x 2');
    expect(p.rounds[0].tokens).toHaveLength(6);
    expect(p.warnings).toHaveLength(1);
  });

  it('영어 낱말 · X자뜨기는 기호로 보지 않는다', () => {
    expect(syms('X자뜨기 1')).toEqual(['xdc']);
    expect(syms('Turn 1')).toBeUndefined();
    expect(syms('Tr 1')).toEqual(['tr']);
  });

  it('기호로 적은 도안도 콧수 검증이 된다', () => {
    const p = parsePattern('시작: 매직링\n1단: × 6 (6코)\n2단: V 6 (12코)\n3단: (× 1, V 1) x 6 (18코)\n4단: (× 1, ∧ 1) x 6 (12코)');
    expect(p.warnings).toEqual([]);
    expect(validatePattern(p, { shape: 'circle', join: 'spiral' }).rounds.every((r) => r.status === 'ok')).toBe(true);
  });

  it('기호 보기 조각: 뜨기만 기호, 나머지는 글자 그대로', () => {
    expect(symbolSegments('시작: 매직링')).toEqual([{ kind: 'start', text: '시작: 매직링' }]);
    expect(symbolSegments('# 3단 마지막: 앞코를 바늘에 걸고 다음 코로')).toEqual([{ kind: 'memo', text: '# 3단 마지막: 앞코를 바늘에 걸고 다음 코로' }]);
    const segs = symbolSegments('3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)');
    expect(segs.map((s) => (s.kind === 'sym' ? `[${s.sym}]` : s.text)).join('')).toBe('3단:([sc] 1, [inc] 1) x 6 (18코)');
    expect(segs[0]).toEqual({ kind: 'round', text: '3단:' });
    expect(segs.at(-1)).toEqual({ kind: 'count', text: '(18코)' });
    const bob = symbolSegments('7단: (긴뜨기 3코 구슬뜨기 1, 사슬 1) x 13').filter((s) => s.kind === 'sym');
    expect(bob.map((s) => s.kind === 'sym' && s.sym)).toEqual(['hdc_bob3', 'ch']);
    const back = symbolSegments('5단: 뒷이랑 짧은뜨기 24코').find((s) => s.kind === 'sym');
    expect(back).toMatchObject({ sym: 'sc', loop: 'back' });
    expect(symbolSegments('11단: 구슬 1, 다음코 걸고').some((s) => s.kind === 'text' && s.text.includes('다음코 걸고'))).toBe(true);
  });

  it('팔레트로 넣을 때 앞 글에 맞춰 띄어쓰기 · 쉼표', () => {
    expect(insertSeparator('')).toBe('');
    expect(insertSeparator('1단:')).toBe(' ');
    expect(insertSeparator('1단: ')).toBe('');
    expect(insertSeparator('3단: (')).toBe('');
    expect(insertSeparator('1단: 짧은뜨기 6코')).toBe(', ');
  });
});

describe('메모 줄 (문의 #70)', () => {
  it('«#» · «//» 줄만 앞 표시를 떼고 모은다', () => {
    expect(memoLines('1단: 짧은뜨기 6\n# 3단 마지막: 앞코를 바늘에 걸고 다음 코로\n  // 실 바꾸기\n#\n2단: 늘리기 6')).toEqual([
      '3단 마지막: 앞코를 바늘에 걸고 다음 코로',
      '실 바꾸기',
    ]);
    expect(memoLines('1단: 짧은뜨기 6')).toEqual([]);
  });
});

describe('symbolSegments - 사슬 구멍', () => {
  it('«사슬 구멍에» 의 사슬은 기호로 바꾸지 않는다', () => {
    const segs = symbolSegments('3단: (사슬 구멍에 짧은뜨기 3코) x 6');
    expect(segs.filter((s) => s.kind === 'sym').map((s) => (s.kind === 'sym' ? s.sym : ''))).toEqual(['sc']);
  });
});
