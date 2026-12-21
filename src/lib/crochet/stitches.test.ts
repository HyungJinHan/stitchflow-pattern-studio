import { describe, expect, it } from 'vitest';
import { parsePattern } from './parser';
import { serializePattern } from './serialize';
import { ALL_SYMS, STITCHES, STITCH_GROUPS, nextStitch } from './stitches';
import { validatePattern } from './validate';

const first = (line: string) => parsePattern(`시작: 매직링\n1단: ${line}`).rounds[0];

describe('기호 추가 (12-14)', () => {
  it('모든 기호가 한 분류에 한 번씩', () => {
    expect(ALL_SYMS.length).toBe(Object.keys(STITCHES).length);
    expect(new Set(ALL_SYMS).size).toBe(ALL_SYMS.length);
  });

  it('새 이름을 읽는다', () => {
    const cases: [string, string][] = [
      ['한길긴뜨기 3코 모아뜨기 1', 'dc3tog'],
      ['1길 긴뜨기 3코 모아뜨기 1', 'dc3tog'],
      ['한길긴뜨기 3코 늘려뜨기 1', 'dc_inc3'],
      ['한길긴뜨기 3코 넣어뜨기 1', 'dc_inc3'],
      ['되돌아 짧은뜨기 1', 'rsc'],
      ['한길긴뜨기 앞걸어뜨기 1', 'fpdc'],
      ['1길 긴뜨기 뒤걸어뜨기 1', 'bpdc'],
      ['긴뜨기 3코 구슬뜨기 1', 'hdc_bob3'],
      ['한길긴뜨기 3코 구슬뜨기 1', 'dc_bob3'],
      ['한길긴뜨기 5코 구슬뜨기 1', 'dc_bob5'],
      ['긴뜨기 4코 팝콘뜨기 1', 'hdc_pop4'],
      ['긴뜨기 5코 팝콘뜨기 1', 'hdc_pop5'],
      ['1길 긴뜨기 5코 팝콘뜨기 1', 'dc_pop5'],
      ['2길 긴뜨기 1', 'tr'],
      ['1길 긴뜨기 1', 'dc'],
      ['1길 긴뜨기 1코 늘려뜨기 1', 'dc_inc'],
      ['1길 긴뜨기 2코 모아뜨기 1', 'dc_dec'],
    ];
    for (const [line, sym] of cases) {
      const r = first(line);
      expect(r.tokens.map((t) => t.sym), line).toEqual([sym]);
    }
  });

  it('#37 (12-15): 남은 기호 4개 · «N코 늘려뜨기» = 한 자리에 N코', () => {
    const cases: [string, string][] = [
      ['긴뜨기 4코 구슬뜨기 1', 'hdc_bob4'],
      ['한길긴뜨기 4코 구슬뜨기 1', 'dc_bob4'],
      ['1길 긴뜨기 4코 구슬뜨기 1', 'dc_bob4'],
      ['한길긴뜨기 4코 팝콘뜨기 1', 'dc_pop4'],
      ['짧은뜨기 3코 모아뜨기 1', 'sc3tog'],
      ['짧은뜨기 3코 늘려뜨기 1', 'inc3'],
      ['짧은뜨기 3코 넣어뜨기 1', 'inc3'],
      ['짧은뜨기 2코 늘려뜨기 1', 'inc'],
      ['한길긴뜨기 2코 늘려뜨기 1', 'dc_inc'],
      ['긴뜨기 2코 넣어뜨기 1', 'hdc_inc'],
      ['한길긴뜨기 3코 모아뜨기 1', 'dc3tog'],
      ['짧은뜨기 2코 모아뜨기 1', 'dec'],
    ];
    for (const [line, sym] of cases) {
      expect(first(line).tokens.map((t) => t.sym), line).toEqual([sym]);
    }
    // 문의 그대로: «짧은뜨기 3코 늘려뜨기 2번» → 3코 늘리기 2번
    const r = parsePattern('시작: 매직링\n1단: 짧은뜨기 3코 늘려뜨기 2번');
    expect(r.warnings).toEqual([]);
    expect(r.rounds[0].tokens.map((t) => t.sym)).toEqual(['inc3', 'inc3']);
  });

  it('짧은뜨기 3코 모아뜨기는 3자리에 1코', () => {
    const p = parsePattern('시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 짧은뜨기 3코 모아뜨기 2번 (2코)\n3단: 긴뜨기 4코 구슬뜨기 2코 (2코)');
    expect(validatePattern(p, { shape: 'circle', join: 'joined' }).rounds.map((r) => r.status)).toEqual(['ok', 'ok', 'ok']);
  });

  it('이랑뜨기 = 뒷이랑 짧은뜨기', () => {
    expect(first('이랑뜨기 6코').tokens).toEqual(Array.from({ length: 6 }, () => ({ sym: 'sc_blo' })));
  });

  it('구슬 · 팝콘은 1자리에 1코, 3코 모아뜨기는 3자리에 1코', () => {
    const p = parsePattern('시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 한길긴뜨기 5코 팝콘뜨기 6코 (6코)\n3단: 한길긴뜨기 3코 모아뜨기 2번 (2코)');
    expect(validatePattern(p, { shape: 'circle', join: 'joined' }).rounds.map((r) => r.status)).toEqual(['ok', 'ok', 'ok']);
  });

  it('편집 후 글로 되돌려도 같은 기호', () => {
    for (const sym of ALL_SYMS) {
      if (sym === 'ch' || sym === 'sl') continue;
      const text = serializePattern({ type: 'magic', chains: 0 }, [{ tokens: [{ sym }, { sym }] }]);
      expect(parsePattern(text).rounds[0].tokens.map((t) => t.sym), text).toEqual([sym, sym]);
    }
  });

  it('무늬 · 장식 · 건너뛰기 콧수', () => {
    const rep = (body: string, prev = 18) => {
      const p = parsePattern(`시작: 매직링\n1단: 짧은뜨기 ${prev}코\n2단: ${body}`);
      expect(p.warnings, body).toEqual([]);
      return validatePattern(p, { shape: 'circle', join: 'joined' }).rounds[1];
    };
    expect(rep('(건너뛰기 2, 조개뜨기 1, 건너뛰기 2, 짧은뜨기 1) x 3 (18코)').status).toBe('ok');
    expect(rep('(X자뜨기 1, 짧은뜨기 1) x 6 (18코)').status).toBe('ok');
    expect(rep('(짧은뜨기 3, 피코뜨기 1) x 6 (18코)').status).toBe('ok');
    expect(rep('(짧은뜨기 3, 피코빼뜨기 1) x 6 (18코)').status).toBe('ok');
    expect(rep('(건너뛰기 3, 솔잎뜨기 1, 건너뛰기 3, 짧은뜨기 1) x 2 (16코)', 16).status).toBe('ok');
    expect(rep('1코 건너뛰고, 짧은뜨기 17코 (17코)').status).toBe('ok');
    expect(first('x자뜨기 1, X자 뜨기 1').tokens.map((t) => t.sym)).toEqual(['xdc', 'xdc']);
  });

  it('#37 답글 (12-15): 사슬 조개뜨기 = 한 자리에 한길긴뜨기 2 · 사슬 1 · 한길긴뜨기 2', () => {
    for (const w of ['사슬 조개뜨기', '조개뜨기 2-1-2', '2-1-2 조개뜨기', '2코 사슬 1 조개뜨기', '한길긴뜨기 2코 사슬 1 조개뜨기', '가운데 사슬 조개뜨기']) {
      expect(first(`${w} 1`).tokens.map((t) => t.sym), w).toEqual(['shell_ch']);
    }
    // 그냥 «조개뜨기» 는 예전대로 5코
    expect(first('조개뜨기 1').tokens.map((t) => t.sym)).toEqual(['shell5']);
    const p = parsePattern('시작: 매직링\n1단: 짧은뜨기 24코\n2단: (건너뛰기 1, 사슬 조개뜨기 1, 건너뛰기 1, 짧은뜨기 1) x 6 (30코)');
    expect(p.warnings).toEqual([]);
    const r = validatePattern(p, { shape: 'circle', join: 'joined' }).rounds[1];
    expect(r).toMatchObject({ status: 'ok', stitches: 30, chainSpaces: 6, consumed: 24 });
  });

  it('클릭 순환: 기본은 예전 순서, 구슬 · 팝콘은 그 안에서만', () => {
    expect(nextStitch('sc')).toBe('inc');
    expect(nextStitch('dc_pop5')).toBe(STITCH_GROUPS.find((g) => g.id === 'cluster')!.syms[0]);
    expect(nextStitch('fpdc')).toBe('bpdc');
    for (const sym of ALL_SYMS) expect(nextStitch(sym)).toBeTruthy();
  });
});

describe('기호 더하기 (12-21)', () => {
  const syms = (t: string) => parsePattern('시작: 매직링\n1단: ' + t).rounds[0].tokens.map((k) => k.sym);

  it('세길긴뜨기 · 걸어 짧은 · 걸어 두길을 읽는다', () => {
    expect(syms('세길긴뜨기 1코, 3길긴뜨기 1코')).toEqual(['dtr', 'dtr']);
    expect(syms('짧은뜨기 앞걸어뜨기 1코, 뒤걸어 짧은뜨기 1코')).toEqual(['fpsc', 'bpsc']);
    expect(syms('두길긴뜨기 앞걸어뜨기 1코, 뒤걸어 두길긴뜨기 1코')).toEqual(['fptr', 'bptr']);
  });

  it('뒷이랑 · 앞이랑 짧은뜨기는 팔레트 기호로 읽고, 다른 뜨기는 꾸밈으로 남긴다', () => {
    expect(syms('뒷이랑 짧은뜨기 1코, 앞이랑 짧은뜨기 1코, 이랑뜨기 1코')).toEqual(['sc_blo', 'sc_flo', 'sc_blo']);
    const t = parsePattern('시작: 매직링\n1단: 뒷이랑 한길긴뜨기 2코').rounds[0].tokens;
    expect(t[0]).toEqual({ sym: 'dc', loop: 'back' });
  });
});

describe('기호표 기호 추가 (12-21)', () => {
  const read = (line: string) => parsePattern(`시작: 매직링\n1단: 짧은뜨기 12코 (12코)\n2단: ${line}`).rounds[1];
  it('새 이름을 읽는다', () => {
    const r = read('바늘 돌려 짧은뜨기 1코, 짧은 링뜨기 1코, 긴뜨기 앞걸어뜨기 1코, 긴뜨기 뒤걸어뜨기 1코, 긴뜨기 2코 구슬뜨기 1코');
    expect(r.tokens.map((t) => t.sym)).toEqual(['sc_twist', 'sc_loop', 'fphdc', 'bphdc', 'hdc_bob2']);
    expect(read('긴뜨기 교차뜨기 1번, 역Y뜨기 1번, 두길긴뜨기 앞걸어 2코 모아뜨기 1번').tokens.map((t) => t.sym)).toEqual(['hdc_x', 'tr_ry', 'fptr2tog']);
    expect(read('긴뜨기 3코 늘려뜨기 1번, 긴뜨기 3코 모아뜨기 1번, 칠보뜨기 1코').tokens.map((t) => t.sym)).toEqual(['hdc_inc3', 'hdc3tog', 'sknot']);
  });
  it('콧수: 3코 늘려 1→3 · 3코 모아 3→1 · 역Y · 두길앞걸 2코 모아 2→1 · 칠보는 사슬처럼', () => {
    const rep = validatePattern(
      parsePattern('시작: 매직링\n1단: 짧은뜨기 12코 (12코)\n2단: (긴뜨기 3코 늘려뜨기 1번, 긴뜨기 3코 모아뜨기 1번, 역Y뜨기 1번, 두길긴뜨기 앞걸어 2코 모아뜨기 1번, 짧은뜨기 4코) x 1 (10코)'),
      { shape: 'circle', join: 'joined' },
    );
    expect(rep.rounds[1].stitches).toBe(3 + 1 + 1 + 1 + 4);
    expect(STITCHES.sknot.consume).toBe(0);
  });
});

describe('기호표 기호 추가 2차 (12-21)', () => {
  const read = (line: string) => parsePattern(`시작: 매직링\n1단: 짧은뜨기 12코 (12코)\n2단: ${line}`).rounds[1];
  it('새 이름을 읽는다', () => {
    expect(read('두길긴뜨기 2코 모아뜨기 1번, 두길긴뜨기 3코 모아뜨기 1번, 두길긴뜨기 2코 늘려뜨기 1번, 두길긴뜨기 3코 늘려뜨기 1번').tokens.map((t) => t.sym)).toEqual(['tr2tog', 'tr3tog', 'tr_inc', 'tr_inc3']);
    expect(read('한길긴뜨기 4코 모아뜨기 1번, 한길 이랑뜨기 1코, 감아뜨기 1코').tokens.map((t) => t.sym)).toEqual(['dc4tog', 'dc_blo', 'bouillon']);
  });
  it('콧수: 모아뜨기 n→1 · 늘려뜨기 1→n', () => {
    const rep = validatePattern(
      parsePattern('시작: 매직링\n1단: 짧은뜨기 12코 (12코)\n2단: 두길긴뜨기 2코 모아뜨기 1번, 두길긴뜨기 3코 모아뜨기 1번, 한길긴뜨기 4코 모아뜨기 1번, 두길긴뜨기 2코 늘려뜨기 1번, 두길긴뜨기 3코 늘려뜨기 1번, 한길긴뜨기 이랑뜨기 1코, 감아뜨기 1코 (10코)'),
      { shape: 'circle', join: 'joined' },
    );
    expect(rep.rounds[1].consumed).toBe(2 + 3 + 4 + 1 + 1 + 1 + 1);
    expect(rep.rounds[1].stitches).toBe(1 + 1 + 1 + 2 + 3 + 1 + 1);
  });
});
