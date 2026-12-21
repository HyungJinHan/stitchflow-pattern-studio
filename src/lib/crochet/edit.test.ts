import { describe, expect, it } from 'vitest';
import { addRound, cycleStitch, deleteStitch, insertStitch, replaceStitch } from './edit';
import { parsePattern } from './parser';

const base = { text: '시작: 매직링\n1단: 짧은뜨기 6코 (6코)', colors: {} };

describe('edit', () => {
  it('코 교체 후 콧수 표기도 갱신된다', () => {
    const s = replaceStitch(base, 0, 0, 'inc', '#f00');
    expect(s.text).toBe('시작: 매직링\n1단: 늘리기 1번, 짧은뜨기 5코 (7코)');
    expect(s.colors['0-0']).toBe('#f00');
  });

  it('끼워넣기와 삭제는 색상 인덱스를 함께 민다', () => {
    const colored = { ...base, colors: { '0-2': '#0f0' } };
    const ins = insertStitch(colored, 0, 0, 'sc');
    expect(parsePattern(ins.text).rounds[0].tokens).toHaveLength(7);
    expect(ins.colors).toEqual({ '0-3': '#0f0' });
    const del = deleteStitch(ins, 0, 1);
    expect(del.colors).toEqual({ '0-2': '#0f0' });
  });

  it('새 단은 이전 단 콧수만큼 채운다', () => {
    const s = addRound(base, 'inc');
    expect(s.text.split('\n')[2]).toBe('2단: 늘리기 6번 (12코)');
  });

  it('클릭 순환', () => {
    const s = cycleStitch(base, 0, 5);
    expect(parsePattern(s.text).rounds[0].tokens[5].sym).toBe('inc');
  });

  describe('바뀐 단의 줄만 다시 쓴다 (메모 · 반복 묶음 지키기)', () => {
    const text = [
      '시작: 원형뜨기',
      '1단: 기둥포함 한길긴뜨기 11 (12코)',
      '# 1단 끝: 메모',
      '2~3단: 기둥포함 (한길긴뜨기 1, 앞걸어뜨기 1) x 6 (12코)',
      '4단: 기둥포함 (한길긴뜨기 늘리기 1, 앞걸어뜨기 1) x 12 (36코)',
    ].join('\n');
    const st = { text, colors: {} };
    const tokensOf = (t: string) => parsePattern(t).rounds.map((r) => r.tokens);

    it('새 단: 다른 줄은 글자 그대로, 새 단은 맨 끝에', () => {
      const s = addRound(st, 'dc');
      expect(s.text).toBe(`${text}\n5단: 한길긴뜨기 36코 (36코)`);
    });

    it('«기초코:» 처럼 적은 시작 줄이 있으면 «시작:» 줄을 덧붙이지 않는다', () => {
      const s = replaceStitch({ text: '기초코: 사슬 10코\n1단: 짧은뜨기 9코 (9코)', colors: {} }, 0, 0, 'hdc');
      expect(s.text).toBe('기초코: 사슬 10코\n1단: 긴뜨기 1코, 짧은뜨기 8코 (9코)');
    });

    it('코 교체: 그 단 줄만 바뀌고 메모 줄은 남는다', () => {
      const s = replaceStitch(st, 0, 3, 'fpdc');
      const lines = s.text.split('\n');
      expect(lines[2]).toBe('# 1단 끝: 메모');
      expect(lines.slice(3)).toEqual(text.split('\n').slice(3));
      expect(tokensOf(s.text)[0][3].sym).toBe('fpdc');
      expect(parsePattern(s.text).warnings).toEqual([]);
    });

    it('범위 줄의 한 단만 바뀌면 단마다 나누고, 반복 묶음은 묶은 채 쓴다', () => {
      const s = replaceStitch(st, 2, 1, 'dc');
      const lines = s.text.split('\n');
      expect(lines[3]).toMatch(/^2단: 기둥포함 \(한길긴뜨기 1, .*앞걸어뜨기 1\) x 6 \(12코\)$/);
      expect(lines[4].startsWith('3단: ')).toBe(true);
      expect(lines[5]).toBe('4단: 기둥포함 (한길긴뜨기 늘리기 1, 앞걸어뜨기 1) x 12 (36코)');
      const before = tokensOf(text);
      const after = tokensOf(s.text);
      expect(after[1]).toEqual(before[1]);
      expect(after[2][1].sym).toBe('dc');
    });

    it('단이 지워지면 뒤 단 번호를 당긴다', () => {
      let s = st;
      for (let i = 0; i < 12; i++) s = deleteStitch(s, 0, 0);
      const lines = s.text.split('\n');
      expect(lines).toEqual(['시작: 원형뜨기', '# 1단 끝: 메모', '1~2단: 기둥포함 (한길긴뜨기 1, 앞걸어뜨기 1) x 6 (12코)', '3단: 기둥포함 (한길긴뜨기 늘리기 1, 앞걸어뜨기 1) x 12 (36코)']);
    });

    it('기둥포함 반복 단을 다시 써도 묶음으로', () => {
      const s = replaceStitch(replaceStitch(st, 3, 3, 'dc'), 3, 3, 'dc_inc');
      expect(s.text.split('\n')[4]).toMatch(/^4단: 기둥포함 \(한길긴뜨기 늘리기 1, .*앞걸어뜨기 1\) x 12 \(36코\)$/);
      expect(tokensOf(s.text)[3]).toEqual(tokensOf(text)[3]);
    });
  });
});

describe('edit - 접어 그린 범위 단 (#127)', () => {
  const flat = { text: '시작: 사슬 4코\n1단: 짧은뜨기 4코\n2~5단: 짧은뜨기 4코\n6단: 짧은뜨기 4코', colors: {} };

  it('range 로 고치면 범위 줄을 지킨 채 모든 단이 바뀐다', () => {
    const s = replaceStitch(flat, 1, 0, 'hdc', undefined, true);
    const lines = s.text.split('\n');
    expect(lines[2]).toMatch(/^2~5단: /);
    expect(lines[2]).toContain('긴뜨기');
    expect(lines).toHaveLength(4);
    const p = parsePattern(s.text);
    for (const r of [1, 2, 3, 4]) expect(p.rounds[r].tokens[0].sym).toBe('hdc');
    expect(p.rounds[5].tokens[0].sym).toBe('sc');
  });

  it('range 끼워넣기 · 지우기도 범위 전체에', () => {
    const ins = insertStitch(flat, 1, 1, 'sc', true);
    expect(ins.text.split('\n')[2]).toMatch(/^2~5단: 짧은뜨기 5코/);
    const del = deleteStitch(flat, 1, 0, true);
    expect(del.text.split('\n')[2]).toMatch(/^2~5단: 짧은뜨기 3코/);
  });

  it('range 없이 고치면 예전처럼 그 단만 나눠 쓴다', () => {
    const s = replaceStitch(flat, 1, 0, 'hdc');
    expect(s.text.split('\n')[2]).toMatch(/^2단: /);
  });
});

describe('뒷이랑 · 앞이랑 짧은뜨기 바꾸기 (12-21)', () => {
  const blo = { text: '시작: 매직링\n1단: 뒷이랑 짧은뜨기 6코 (6코)', colors: {} };
  const syms = (t: string) => parsePattern(t).rounds[0].tokens.map((k) => `${k.sym}${k.loop ? ':' + k.loop : ''}`);

  it('짧은뜨기로 바꾸면 뒷이랑이 빠진다', () => {
    expect(syms(replaceStitch(blo, 0, 0, 'sc').text)[0]).toBe('sc');
  });

  it('다른 뜨기로 바꾸면 뒷이랑을 그대로 옮긴다', () => {
    expect(syms(replaceStitch(blo, 0, 0, 'dc').text)[0]).toBe('dc:back');
  });

  it('앞이랑으로 바꾸면 앞이랑만 남는다', () => {
    expect(syms(replaceStitch(blo, 0, 0, 'sc_flo').text)[0]).toBe('sc_flo');
  });

  it('뒷이랑 한길긴뜨기를 짧은뜨기로 바꾸면 뒷이랑 짧은뜨기', () => {
    const dcb = { text: '시작: 매직링\n1단: 뒷이랑 한길긴뜨기 6코 (6코)', colors: {} };
    expect(syms(replaceStitch(dcb, 0, 0, 'sc').text)[0]).toBe('sc_blo');
  });
});
