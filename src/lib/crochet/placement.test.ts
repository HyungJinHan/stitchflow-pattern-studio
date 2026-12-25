import { afterEach, describe, expect, it } from 'vitest';
import { setCustomLibrary } from './custom';
import { computeLayout } from './layout';
import { parsePattern } from './parser';
import { drawnHeight } from './placement';
import type { CustomSymbol } from './types';

const v: CustomSymbol = { id: 'u_v', name: '브이', short: '브이', kind: 'parts', parts: [{ sym: 'fpdc', x: 0, y: 0, scale: 1, rot: 0 }], consume: 1, produce: 1, height: 3, group: '' };
const at = (text: string, height = 3) => {
  setCustomLibrary([{ ...v, height }]);
  return drawnHeight(computeLayout(parsePattern(text), { shape: 'flat', join: 'joined' }), 'u_v');
};
afterEach(() => setCustomLibrary([]));

describe('도식에서 기호가 그려지는 길이', () => {
  it('한길긴뜨기 단 · 짧은뜨기 단 · 두길긴뜨기와 섞인 단', () => {
    expect(at('시작: 사슬 10코\n1단: 한길긴뜨기 4코, 브이 1코, 한길긴뜨기 5코')).toBe(33);
    expect(at('시작: 사슬 10코\n1단: 짧은뜨기 4코, 브이 1코, 짧은뜨기 5코', 1)).toBe(15);
    expect(at('시작: 사슬 10코\n1단: 두길긴뜨기 4코, 브이 1코, 두길긴뜨기 5코')).toBe(42);
  });
  it('아직 안 썼거나 도식이 없으면 null', () => {
    expect(at('시작: 사슬 5코\n1단: 한길긴뜨기 5코')).toBeNull();
    expect(drawnHeight(null, 'u_v')).toBeNull();
  });
});
