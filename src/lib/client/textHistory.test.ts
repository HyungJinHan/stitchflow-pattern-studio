import { describe, expect, it } from 'vitest';
import { canMerge, diffText, lineOfPos, TYPING_GAP_MS, type TypingGroup } from './textHistory';

describe('diffText', () => {
  it('글자 넣기 · 지우기 · 바꾸기', () => {
    expect(diffText('1단: 짧은뜨기', '1단: 짧은뜨기 6')).toEqual({ start: 8, removed: '', inserted: ' 6' });
    expect(diffText('abcdef', 'abef')).toEqual({ start: 2, removed: 'cd', inserted: '' });
    expect(diffText('abc', 'aXc')).toEqual({ start: 1, removed: 'b', inserted: 'X' });
    expect(diffText('aa', 'aaa')).toEqual({ start: 2, removed: '', inserted: 'a' });
    expect(diffText('same', 'same')).toEqual({ start: 4, removed: '', inserted: '' });
  });
});

describe('lineOfPos', () => {
  it('줄 번호', () => {
    expect(lineOfPos('a\nb\nc', 0)).toBe(0);
    expect(lineOfPos('a\nb\nc', 2)).toBe(1);
    expect(lineOfPos('a\nb\nc', 5)).toBe(2);
  });
});

describe('canMerge', () => {
  const g = (o: Partial<TypingGroup> = {}): TypingGroup => ({ partId: 'p', at: 1000, line: 0, closed: false, ...o });
  const ch = (inserted: string, removed = '') => ({ start: 0, inserted, removed });
  it('같은 파츠 · 같은 줄 · 1초 안이면 붙인다', () => {
    expect(canMerge(g(), 'p', ch('a'), 0, 1500)).toBe(true);
  });
  it('처음 · 닫힌 단계 · 다른 파츠 · 다른 줄 · 오래 멈춤 · 줄바꿈은 새 단계', () => {
    expect(canMerge(null, 'p', ch('a'), 0, 1500)).toBe(false);
    expect(canMerge(g({ closed: true }), 'p', ch('a'), 0, 1500)).toBe(false);
    expect(canMerge(g(), 'q', ch('a'), 0, 1500)).toBe(false);
    expect(canMerge(g(), 'p', ch('a'), 1, 1500)).toBe(false);
    expect(canMerge(g(), 'p', ch('a'), 0, 1000 + TYPING_GAP_MS + 1)).toBe(false);
    expect(canMerge(g(), 'p', ch('\n'), 0, 1500)).toBe(false);
    expect(canMerge(g(), 'p', ch('', '\n'), 0, 1500)).toBe(false);
  });
});
