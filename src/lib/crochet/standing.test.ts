import { describe, expect, it } from 'vitest';
import { replaceStitch } from './edit';
import { computeLayout } from './layout';
import { parsePattern } from './parser';
import { serializePattern } from './serialize';
import { validatePattern } from './validate';

// 문의 #75 — «기둥포함» = 기둥 사슬을 그 단 첫 코 1개로 센다
const INQUIRY = '시작: 원형뜨기\n1단: 기둥포함 한길긴뜨기 11(12코)\n2단: (기둥포함  앞걸어뜨기)x11(12코)';

describe('기둥포함', () => {
  it('문의 도안: 기둥 1코 + 적힌 코로 읽고 콧수가 맞는다', () => {
    const p = parsePattern(INQUIRY);
    expect(p.warnings).toEqual([]);
    const [r1, r2] = p.rounds;
    expect(r1.tokens).toHaveLength(12);
    expect(r1.tokens[0]).toEqual({ sym: 'dc', standing: true });
    expect(r1.tokens.slice(1).every((t) => t.sym === 'dc' && !t.standing)).toBe(true);
    expect(r2.tokens[0]).toEqual({ sym: 'dc', standing: true });
    expect(r2.tokens.slice(1).map((t) => t.sym)).toEqual(Array(11).fill('fpdc'));
    // 기둥이 첫 코 자리에 들어가니 따로 그리는 기둥 사슬은 없다
    expect(p.rounds.map((r) => r.turningChains)).toEqual([0, 0]);
    const rep = validatePattern(p, { shape: 'circle', join: 'joined' });
    expect(rep.rounds.map((r) => [r.stitches, r.status])).toEqual([[12, 'ok'], [12, 'ok']]);
  });

  it('적힌 콧수 안에 기둥이 들어 있으면 첫 코를 기둥으로 본다', () => {
    const p = parsePattern('시작: 원형뜨기\n1단: 한길긴뜨기 12코 (기둥 포함) (12코)');
    expect(p.warnings).toEqual([]);
    expect(p.rounds[0].tokens).toHaveLength(12);
    expect(p.rounds[0].tokens[0].standing).toBe(true);
  });

  it('높이에 맞는 기둥: 긴뜨기 = 사슬 2, 짧은뜨기 기둥 없는 단은 그대로', () => {
    const p = parsePattern('시작: 원형뜨기\n1단: 기둥포함 긴뜨기 7 (8코)\n2단: 짧은뜨기 8 (8코)');
    expect(p.rounds[0].tokens[0]).toEqual({ sym: 'hdc', standing: true });
    expect(p.rounds[1].turningChains).toBe(1);
    const layout = computeLayout(p, { shape: 'circle', join: 'joined' });
    expect(layout.rounds[0].turning).toHaveLength(0);
    expect(layout.rounds[0].stitches[0].standing).toBe(2);
    expect(layout.rounds[0].stitches[1].standing).toBeUndefined();
  });

  it('글 ↔ 도식 왕복: 기둥포함이 유지되고, 기둥 자리를 바꾸면 빠진다', () => {
    const p = parsePattern(INQUIRY);
    const text = serializePattern(p.start, p.rounds);
    expect(text).toContain('1단: 기둥포함 한길긴뜨기 11코 (12코)');
    expect(parsePattern(text).rounds.map((r) => r.tokens.length)).toEqual([12, 12]);
    const edited = replaceStitch({ text: INQUIRY, colors: {} }, 0, 0, 'sc');
    expect(edited.text).toContain('1단: 짧은뜨기 1코, 한길긴뜨기 11코 (12코)');
  });
});

describe('걸어뜨기 이름 (문의 #70)', () => {
  it('앞 · 뒤를 적은 걸어뜨기만 읽는다', () => {
    expect(parsePattern('앞걸어뜨기 1, 뒤걸어뜨기 1').rounds[0].tokens.map((x) => x.sym)).toEqual(['fpdc', 'bpdc']);
  });
  it('앞 · 뒤 없는 «걸어뜨기» · «앞코 걸어뜨기» 는 앞걸어뜨기로 읽지 않고 경고한다 (다른 동작)', () => {
    for (const w of ['걸어뜨기', '앞코걸어뜨기', '뒤코 걸어뜨기']) {
      const p = parsePattern(`1단: 짧은뜨기 5, ${w} 1`);
      expect(p.rounds[0].tokens.map((x) => x.sym), w).toEqual(Array(5).fill('sc'));
      expect(p.warnings.map((x) => x.msg).join(), w).toContain('해석하지 못한 부분');
    }
  });
});

// 문의 #75 답(12-15): 2단은 기둥(한길긴뜨기 1코) 자리에 앞걸어뜨기를 한 번 더 — 모든 자리 앞걸어뜨기 2코씩, 기둥포함 24코
const BAG = '시작: 원형뜨기\n1단: 기둥포함 한길긴뜨기 11 (12코)\n2단: 기둥포함 (앞걸어뜨기 2코 늘려뜨기) x 12 (24코)';

describe('늘리기 단의 기둥포함 (문의 #75 답)', () => {
  it('앞걸어뜨기 2코 늘려뜨기 = 1자리에 앞걸어뜨기 2코', () => {
    const p = parsePattern('시작: 원형뜨기\n1단: 한길긴뜨기 12 (12코)\n2단: 앞걸어뜨기 2코 늘려뜨기 12번 (24코)\n3단: (뒤걸어뜨기 늘리기 1, 뒤걸어뜨기 1) x 12 (36코)');
    expect(p.warnings).toEqual([]);
    expect(p.rounds[1].tokens.every((t) => t.sym === 'fpdc_inc')).toBe(true);
    expect(p.rounds[2].tokens[0].sym).toBe('bpdc_inc');
    const rep = validatePattern(p, { shape: 'circle', join: 'joined' });
    expect(rep.rounds.map((r) => [r.stitches, r.status])).toEqual([[12, 'ok'], [24, 'ok'], [36, 'ok']]);
  });

  it('첫 늘리기를 기둥 + 같은 자리 앞걸어뜨기로 나누고 24코가 맞는다', () => {
    const p = parsePattern(BAG);
    expect(p.warnings).toEqual([]);
    const r2 = p.rounds[1];
    expect(r2.tokens[0]).toEqual({ sym: 'dc', standing: true });
    expect(r2.tokens[1]).toEqual({ sym: 'fpdc', same: true });
    expect(r2.tokens.slice(2).map((t) => t.sym)).toEqual(Array(11).fill('fpdc_inc'));
    expect(r2.turningChains).toBe(0);
    const rep = validatePattern(p, { shape: 'circle', join: 'joined' });
    expect(rep.rounds.map((r) => [r.stitches, r.consumed, r.status])).toEqual([[12, 12, 'ok'], [24, 12, 'ok']]);
  });

  it('같은 자리 코는 기둥 바로 옆에 놓이고, 3단은 24코에 이어 뜬다', () => {
    const p = parsePattern(BAG + '\n3단: 기둥포함 (한길긴뜨기 늘리기 1, 앞걸어뜨기 1) x 12 (36코)');
    expect(p.warnings).toEqual([]);
    const rep = validatePattern(p, { shape: 'circle', join: 'joined' });
    expect(rep.rounds.at(-1)).toMatchObject({ stitches: 36, consumed: 24, status: 'ok' });
    const lay = computeLayout(p, { shape: 'circle', join: 'joined' });
    const st = lay.rounds[1].stitches;
    expect(st[0].standing).toBe(3);
    expect(st[1].same).toBe(true);
  });

  it('글 ↔ 도식 왕복: 다시 첫 늘리기 하나로 적힌다', () => {
    const p = parsePattern(BAG);
    const text = serializePattern(p.start, p.rounds);
    expect(text).toContain('2단: 기둥포함 앞걸어뜨기 2코 늘려뜨기 12번');
    expect(parsePattern(text).rounds[1].tokens).toEqual(p.rounds[1].tokens);
  });

  it('기둥 자리를 다른 코로 바꾸면 같은 자리 표시도 빠진다', () => {
    const next = replaceStitch({ text: BAG, colors: {} }, 1, 0, 'fpdc');
    const p = parsePattern(next.text);
    expect(p.rounds[1].tokens.some((t) => t.standing || t.same)).toBe(false);
  });
});

describe('한 코에 여러 코 · 기둥과 같은 자리', () => {
  const ok = (text: string) => {
    const p = parsePattern(text);
    const r = validatePattern(p, { shape: 'circle', join: 'joined' });
    expect(p.warnings).toEqual([]);
    return { p, r, counts: r.rounds.map((x) => `${x.stitches}:${x.status}`) };
  };
  const HEAD = '시작: 원형뜨기\n1단: 기둥포함 한길긴뜨기 11코 (12코)\n';

  it('«( … 한 코에) x 12» — 묶음 첫 코만 자리를 쓰고 나머지는 같은 자리', () => {
    const { p, counts } = ok(`${HEAD}2단: (한길긴뜨기 1, 앞걸어뜨기 1 한 코에) x 12 (24코)`);
    expect(counts).toEqual(['12:ok', '24:ok']);
    expect(p.rounds[1].tokens.slice(0, 4)).toEqual([{ sym: 'dc' }, { sym: 'fpdc', same: true }, { sym: 'dc' }, { sym: 'fpdc', same: true }]);
  });

  it('«한 코에 ( … )» · «같은 코에» 도 같다', () => {
    const a = ok(`${HEAD}2단: 한 코에 (한길긴뜨기 1, 앞걸어뜨기 1) x 12 (24코)`).p.rounds[1].tokens;
    const b = ok(`${HEAD}2단: (한길긴뜨기 1, 앞걸어뜨기 1, 같은 코에) x 12 (24코)`).p.rounds[1].tokens;
    const c = ok(`${HEAD}2단: (한길긴뜨기 1, 앞걸어뜨기 1 한 코에) x 12 (24코)`).p.rounds[1].tokens;
    expect(a).toEqual(c);
    expect(b).toEqual(c);
  });

  it('«한 코에 하나씩» 은 그대로 (이전 단 콧수만큼)', () => {
    const { p } = ok(`${HEAD}2단: 한 코에 한길긴뜨기 하나씩`);
    expect(p.rounds[1].tokens).toHaveLength(12);
  });

  it('기둥포함 묶음 단 — 기둥이 첫 묶음의 한길을 맡는다, 글로 되돌려도 같다', () => {
    const text = `${HEAD}2단: 기둥포함 (한길긴뜨기 1, 앞걸어뜨기 1 한 코에) x 12 (24코)`;
    const { p, counts } = ok(text);
    expect(counts).toEqual(['12:ok', '24:ok']);
    expect(p.rounds[1].tokens.slice(0, 3)).toEqual([{ sym: 'dc', standing: true }, { sym: 'fpdc', same: true }, { sym: 'dc' }]);
    const back = serializePattern(p.start, p.rounds);
    expect(back).toContain('2단: 기둥포함 (한길긴뜨기 1, 한길긴뜨기 앞걸어뜨기 1 한 코에) x 12 (24코)');
    expect(parsePattern(back).rounds[1].tokens).toEqual(p.rounds[1].tokens);
  });

  it('«기둥포함 한길긴뜨기 1코, …» 가 1자리 넘치면 기둥과 한 코에 뜬 것으로 (늘리기)', () => {
    const r2 = `2단: 기둥포함 (한길긴뜨기 1, 앞걸어뜨기 1 한 코에) x 12 (24코)`;
    const r3 = `3단: 기둥포함 한길긴뜨기 1코, 한길긴뜨기 앞걸어뜨기 1코, ${Array(11).fill('한길긴뜨기 늘리기 1번, 한길긴뜨기 앞걸어뜨기 1코').join(', ')} (36코)`;
    const { p, counts } = ok(`${HEAD}${r2}\n${r3}`);
    expect(counts).toEqual(['12:ok', '24:ok', '36:ok']);
    expect(p.rounds[2].tokens.slice(0, 3)).toEqual([{ sym: 'dc', standing: true }, { sym: 'dc', same: true }, { sym: 'fpdc' }]);
    // 늘리기로 적은 것과 같다
    const inc = ok(`${HEAD}${r2}\n3단: 기둥포함 (한길긴뜨기 늘리기 1, 앞걸어뜨기 1) x 12 (36코)`).p.rounds[2].tokens;
    expect(p.rounds[2].tokens).toEqual(inc);
  });

  it('1자리 넘치지 않으면 예전처럼 기둥 1코를 더한다', () => {
    const { p, counts } = ok(`${HEAD}2단: 기둥포함 한길긴뜨기 11코 (12코)`);
    expect(counts).toEqual(['12:ok', '12:ok']);
    expect(p.rounds[1].tokens.some((t) => t.same)).toBe(false);
  });

  it('형진님 가방 도안 (긴 글) — 2단만 «한 코에» 로 적으면 모두 맞는다', () => {
    const H = '한길긴뜨기 1코', A = '한길긴뜨기 앞걸어뜨기 1코', I = '한길긴뜨기 늘리기 1번';
    const rep = (xs: string[], n: number) => Array.from({ length: n }, () => xs).flat().join(', ');
    const text = [
      '시작: 원형뜨기',
      '1단: 기둥포함 한길긴뜨기 11코 (12코)',
      '2단: 기둥포함 (한길긴뜨기 1, 앞걸어뜨기 1 한 코에) x 12 (24코)',
      `3단: 기둥포함 ${H}, ${A}, ${rep([I, A], 11)} (36코)`,
      `4단: 기둥포함 ${I}, ${A}, ${rep([H, I, A], 11)} (48코)`,
      `5단: 기둥포함 ${H}, ${I}, ${A}, ${rep(['한길긴뜨기 2코', I, A], 11)} (60코)`,
      `6단: 기둥포함 한길긴뜨기 2코, ${I}, ${A}, ${rep(['한길긴뜨기 3코', I, A], 11)} (72코)`,
    ].join('\n');
    expect(ok(text).counts).toEqual(['12:ok', '24:ok', '36:ok', '48:ok', '60:ok', '72:ok']);
  });
});
