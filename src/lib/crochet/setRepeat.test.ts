import { describe, expect, it } from 'vitest';
import { compactLines } from './compact';
import { addRound, deleteStitch, insertStitch, replaceStitch } from './edit';
import { computeLayout, layoutPart, type LayoutOptions } from './layout';
import { nextRoundLine } from './lineMarks';
import { parsePattern } from './parser';
import { sourceIn } from './setRepeat';
import { validatePattern } from './validate';

const BODY = '시작: 사슬 16코\n1단: 짧은뜨기 16코 (16코)\n2단: 한길긴뜨기 16코 (16코)\n3단: (짧은뜨기 1, 긴뜨기 1) x 8 (16코)';
const SET = `${BODY}\n4~30단: 1~3단 반복\n31단: 짧은뜨기 16코 (16코)`;
const lay = (text: string, o: Partial<LayoutOptions> = {}) => computeLayout(parsePattern(text), { shape: 'flat', join: 'joined', ...o });
const syms = (text: string, r: number) => parsePattern(text).rounds[r].tokens.map((t) => t.sym).join(' ');
const st = (text: string) => ({ text, colors: {} });
const ok = (text: string) => validatePattern(parsePattern(text), { shape: 'flat', join: 'joined' }).rounds.every((r) => r.status === 'ok');

describe('세트 반복 읽기', () => {
  it('«4~30단: 1~3단 반복» 은 1~3단을 차례로 되풀이한다', () => {
    const p = parsePattern(SET);
    expect(p.warnings).toEqual([]);
    expect(p.rounds.map((r) => r.number)).toEqual(Array.from({ length: 31 }, (_, i) => i + 1));
    for (let r = 3; r < 30; r++) expect(p.rounds[r].tokens).toEqual(p.rounds[r % 3].tokens);
    expect(p.rounds[4].turningChains).toBe(p.rounds[1].turningChains);
    expect(ok(SET)).toBe(true);
  });

  for (const line of ['4단~30단: 1단~3단 반복', '4-30단: 1-3단을 반복', '4~30단: 1~3단 반복 (16코)', '4 ~ 30단 : 1 ~ 3단 반복'])
    it(line, () => {
      const p = parsePattern(`${BODY}\n${line}`);
      expect(p.warnings).toEqual([]);
      expect(p.rounds).toHaveLength(30);
    });

  it('세트 중간에 끝나거나, 세트를 다시 세트로 되풀이해도 읽는다', () => {
    expect(syms(`${BODY}\n4~29단: 1~3단 반복`, 28)).toBe(syms(BODY, 1));
    const nested = parsePattern(`${BODY}\n4~6단: 1~3단 반복\n7~12단: 1~6단 반복`);
    expect(nested.rounds[9].set?.src).toBe(0);
    expect(nested.rounds[11].tokens).toEqual(nested.rounds[2].tokens);
  });

  it('읽지 못하는 말 · 없는 단은 까닭을 알려 주고 엉뚱한 단을 만들지 않는다', () => {
    for (const line of ['1~3단 반복', '4~30단: 1~3단과 같음', '4~30단: 1~3단 9번 반복', '4~30단: 2~5단 반복', '4~30단: 0~2단 반복', '30~4단: 1~3단 반복']) {
      const p = parsePattern(`${BODY}\n${line}`);
      expect(p.rounds, line).toHaveLength(3);
      expect(p.warnings, line).toHaveLength(1);
    }
  });

  it('원래 되던 «한코에 하나씩 반복» · «6회 반복» 은 그대로', () => {
    expect(parsePattern(`${BODY}\n4~6단: 한코에 하나씩 반복`).rounds).toHaveLength(6);
    expect(parsePattern('시작: 매직링\n1단: 짧은뜨기 6코\n2단: [짧은뜨기 1, 늘리기 1] 3회 반복 (9코)').warnings).toEqual([]);
  });
});

describe('세트 반복 고치기', () => {
  it('본뜬 단을 고쳐도, 되풀이한 단을 고쳐도 세트 줄은 남고 모두 함께 바뀐다', () => {
    const a = replaceStitch(st(SET), 1, 0, 'hdc').text;
    const b = replaceStitch(st(SET), 28, 0, 'hdc').text;
    expect(b).toBe(a);
    expect(a).toContain('4~30단: 1~3단 반복');
    expect(syms(a, 28)).toBe(syms(a, 1));
    expect(insertStitch(st(SET), 7, 0, 'sc').text).toBe(insertStitch(st(SET), 1, 0, 'sc').text);
    expect(deleteStitch(st(SET), 7, 0).text).toBe(deleteStitch(st(SET), 1, 0).text);
  });

  it('본뜬 단이 범위 줄이면 범위째 바뀐다', () => {
    const t = `시작: 사슬 4코\n1~2단: 짧은뜨기 4코\n3단: 긴뜨기 4코\n4~9단: 1~3단 반복`;
    const next = replaceStitch(st(t), 3, 0, 'dc').text;
    expect(next).toContain('1~2단: 한길긴뜨기 1코, 짧은뜨기 3코');
    expect(next).toContain('4~9단: 1~3단 반복');
  });

  it('본뜬 단이 지워지면 되풀이한 단도 지워지고 번호가 맞는다', () => {
    const t = '시작: 사슬 1코\n1단: 짧은뜨기 1코\n2단: 긴뜨기 1코\n3단: 한길긴뜨기 1코\n4~9단: 1~3단 반복\n10단: 짧은뜨기 1코';
    const next = deleteStitch(st(t), 1, 0).text;
    expect(next.split('\n').slice(1)).toEqual(['1단: 짧은뜨기 1코', '2단: 한길긴뜨기 1코', '3~6단: 1~2단 반복', '7단: 짧은뜨기 1코']);
    expect(parsePattern(next).warnings).toEqual([]);
  });

  it('새 단 · 「+ 다음 단」 · 반복 줄여 쓰기', () => {
    const t = `${BODY}\n4~30단: 1~3단 반복`;
    expect(addRound(st(t), 'sc').text.split('\n').slice(-2)[0]).toBe('4~30단: 1~3단 반복');
    expect(nextRoundLine(t, parsePattern(t).rounds.map((r) => r.line))).toBe('31단: (짧은뜨기 1, 긴뜨기 1) x 8 (16코)');
    const u = `${BODY}\n4~29단: 1~3단 반복`;
    expect(nextRoundLine(u, parsePattern(u).rounds.map((r) => r.line))).toBe('30단: 한길긴뜨기 16코 (16코)');
    expect(compactLines(SET)).toEqual(SET.split('\n'));
  });
});

describe('세트 반복 그리기', () => {
  for (const flatDir of ['turn', 'oneway', 'round'] as const)
    it(`평면 ${flatDir}: 되풀이한 단을 띠 하나로 접고, 모두 그리기면 31단`, () => {
      const l = lay(SET, { flatDir });
      expect(l.rounds.map((r) => r.number)).toEqual([1, 2, 3, 31]);
      expect(l.sets).toMatchObject([{ r0: 3, r1: 29, srcs: [0, 1, 2], first: 4, last: 30 }]);
      // 띠는 3단 위 · 31단 아래
      const [below, above] = [l.rounds[2], l.rounds[3]].map((r) => r.stitches[0].y);
      expect(l.sets![0].y1).toBeLessThan(below);
      expect(l.sets![0].y0).toBeGreaterThan(above);
      const full = lay(SET, { flatDir, setView: 'full' });
      expect(full.rounds).toHaveLength(31);
      expect(full.sets).toBeUndefined();
    });

  it('왕복: 접어도 뒤 단의 방향이 맞다', () => {
    expect(lay(SET).rounds[3].label.text).toBe('← 31');
    expect(lay(SET.replace('30단', '29단').replace('31단', '30단')).rounds[3].label.text).toBe('30 →');
  });

  it('원형은 모두 그린다 · 한 단만 되풀이하면 접지 않는다', () => {
    expect(lay('시작: 매직링\n1단: 짧은뜨기 6코\n2단: 긴뜨기 6코\n3~8단: 1~2단 반복', { shape: 'circle' }).rounds).toHaveLength(8);
    expect(lay(`${BODY}\n4단: 1단 반복`).rounds).toHaveLength(4);
  });

  it('뜨는 중: 지금 단이 본뜬 단을 찾는다', () => {
    const { sets } = lay(SET);
    expect([2, 3, 4, 28, 30].map((r) => sourceIn(sets, r))).toEqual([null, 0, 1, 1, null]);
  });
});

describe('세트로 되풀이되는 무늬의 가운데 생략', () => {
  const PAT = '시작: 사슬 60코 원형코\n1단: 짧은뜨기 60코 (60코)\n2~10단: (한길긴뜨기 3, 앞걸어뜨기 1) x 15 (60코)\n11단: (짧은뜨기 1, 긴뜨기 1) x 30 (60코)';
  const around = (t: string, o: Partial<LayoutOptions> = {}) => lay(t, { flatDir: 'round', ...o });
  const gaps = (t: string, o: Partial<LayoutOptions> = {}) => around(t, o).fold?.gaps.map((g) => g.count);

  it('세트 크기가 단마다 달라도 함께 맞는 크기로 접는다', () => {
    expect(gaps(PAT)).toEqual([52]);
    expect(around(PAT).rounds.map((r) => r.stitches.length)).toEqual([8, 8, 8]);
    expect(gaps(PAT, { foldKeep: 5 })).toEqual([44]);
  });

  it('시작 자리를 옮겨도 · 기둥포함이어도 접는다', () => {
    expect(gaps(PAT.replace('원형코', '원형코, 오른쪽에서 15코째부터'))).toEqual([52]);
    expect(gaps(PAT.replace('2~10단: ', '2~10단: 기둥포함 '))).toEqual([52]);
  });

  it('가운데 한 코를 바꾸거나 옮기면 그 세트와 다음 세트를 보여 준다', () => {
    const p = parsePattern(PAT);
    const count = p.rounds[0].tokens.length;
    const l = layoutPart(p, { shape: 'flat', join: 'joined', flatDir: 'round', moves: { '1': { n: count, k: 'flat-round', s: { '30': [0, -5, 0] } } } });
    expect(l.fold!.gaps).toHaveLength(2);
    expect(l.rounds[1].stitches.some((s) => s.s === 30)).toBe(true);
  });

  it('되풀이되지 않거나 콧수가 달라지면 접지 않는다', () => {
    expect(gaps('시작: 사슬 30코 원형코\n1단: 짧은뜨기 30코\n2단: (짧은뜨기 4, 늘리기 1) x 6 (36코)')).toBeUndefined();
  });

  it('세트 반복과 함께: 1~3단만, 가운데도 접는다', () => {
    const l = around('시작: 사슬 60코 원형코\n1단: 짧은뜨기 60코\n2단: (한길긴뜨기 3, 앞걸어뜨기 1) x 15\n3단: (짧은뜨기 1, 긴뜨기 1) x 30\n4~30단: 1~3단 반복\n31단: 짧은뜨기 60코');
    expect(l.rounds).toHaveLength(4);
    expect(l.fold?.gaps.map((g) => g.count)).toEqual([52]);
    expect(l.sets![0].w).toBeCloseTo(l.fold!.gaps[0].w + 8 * 24, 0);
  });
});
