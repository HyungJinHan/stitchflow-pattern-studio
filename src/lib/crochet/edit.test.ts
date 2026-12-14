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
});
