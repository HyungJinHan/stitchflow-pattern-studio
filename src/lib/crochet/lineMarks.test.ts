import { describe, expect, it } from 'vitest';
import { lineAt, lineMarks, nextRoundLine } from './lineMarks';
import { parsePattern } from './parser';
import { validatePattern } from './validate';

const marksOf = (text: string) => {
  const p = parsePattern(text);
  const rep = validatePattern(p, { shape: 'circle', join: 'joined' });
  return lineMarks(text, p.rounds.map((r) => r.line), rep, p.warnings);
};

describe('단 표시줄', () => {
  it('시작 · 단 콧수 · 메모 · 빈 줄', () => {
    const m = marksOf('시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n# 실 바꾸기\n\n2단: 늘리기 6번 (12코)');
    expect(m.map((x) => x.kind)).toEqual(['start', 'round', 'memo', 'none', 'round']);
    expect(m[1]).toMatchObject({ label: '1단', count: 6, status: 'ok' });
    expect(m[4]).toMatchObject({ label: '2단', count: 12, status: 'ok' });
  });

  it('틀린 단은 까닭을 함께 담는다', () => {
    const m = marksOf('시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 5번 (12코)');
    expect(m[2].status).toBe('error');
    expect(m[2].messages[0]).toContain('적힌 콧수는 12코');
  });

  it('범위 단은 한 줄에 «7~9단» 으로', () => {
    const m = marksOf('시작: 매직링\n1단: 짧은뜨기 6코\n2~4단: 짧은뜨기 6코 (6코)');
    expect(m[2]).toMatchObject({ label: '2~4단', count: 6, rounds: [1, 2, 3] });
  });

  it('읽지 못한 줄은 ⚠', () => {
    const m = marksOf('시작: 매직링\n1단: 짧은뜨기 6코, 걸어뜨기 1');
    expect(m[1].status).toBe('warn');
    expect(m[1].messages.some((x) => x.includes('해석하지 못한 부분'))).toBe(true);
  });

  it('커서 위치 → 줄 번호', () => {
    expect(lineAt('ab\ncd\nef', 0)).toBe(0);
    expect(lineAt('ab\ncd\nef', 4)).toBe(1);
    expect(lineAt('ab\ncd\nef', 8)).toBe(2);
  });
});

describe('nextRoundLine', () => {
  it('마지막 단을 본떠 번호를 올린다', () => {
    const text = '시작: 원형뜨기\n1단: 기둥포함 한길긴뜨기 11 (12코)\n# 메모\n2~3단: 기둥포함 한길긴뜨기 11 (12코)';
    expect(nextRoundLine(text, [2, 4, 4])).toBe('4단: 기둥포함 한길긴뜨기 11 (12코)');
  });
  it('단이 없으면 1단', () => {
    expect(nextRoundLine('시작: 매직링', [])).toBe('1단: ');
  });
  it('번호 없이 적힌 단은 단 개수로', () => {
    expect(nextRoundLine('짧은뜨기 6코', [1])).toBe('2단: 짧은뜨기 6코');
  });
});
