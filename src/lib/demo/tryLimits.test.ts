import { describe, expect, it } from 'vitest';
import { DEMO_PROJECT } from './bear';
import { insertStitch, replaceStitch } from '@/lib/crochet/edit';
import { TRY_MAX_CHARS, tryLimit } from './tryLimits';

const parts = DEMO_PROJECT.data.parts;
const head = parts[0];

describe('체험 한도', () => {
  it('예시 곰돌이의 모든 파츠는 한도 안', () => {
    for (const p of parts) expect(tryLimit(p.text, parts, p.id), p.name).toBeNull();
  });
  it('글자 수를 넘으면 chars', () => {
    expect(tryLimit(head.text + '\n#' + 'ㄱ'.repeat(TRY_MAX_CHARS), parts, head.id)).toBe('chars');
  });
  it('16단 째를 적으면 rounds', () => {
    expect(tryLimit(head.text + '\n15단: 짧은뜨기 6코 (6코)\n16단: 짧은뜨기 6코 (6코)', parts, head.id)).toBe('rounds');
  });
  it('범위로 단을 늘려도 rounds', () => {
    expect(tryLimit('시작: 매직링\n1~20단: 짧은뜨기 6코 (6코)', parts, head.id)).toBe('rounds');
  });
  it('뜨기를 다 적기 전에도 16단이면 rounds', () => {
    expect(tryLimit(head.text + '\n15단: 짧은뜨기 6코 (6코)\n16단: 짧', parts, head.id)).toBe('rounds');
  });
  it('«단» 없이 번호만 적어도 16부터 rounds', () => {
    expect(tryLimit(head.text + '\n16: 짧뜨기 6코', parts, head.id)).toBe('rounds');
  });
  it('기초가 아닌 기호는 syms', () => {
    expect(tryLimit('시작: 매직링\n1단: 두길긴뜨기 6코 (6코)', parts, head.id)).toBe('syms');
  });
  it('도식에서 기호를 넣거나 바꿔도 예시 파츠는 한도 안', () => {
    for (const p of parts) {
      const s = { text: p.text, colors: p.colors };
      expect(tryLimit(insertStitch(s, 2, 0, 'sc').text, parts, p.id), p.name).toBeNull();
      expect(tryLimit(replaceStitch(s, 2, 0, 'hdc').text, parts, p.id), p.name).toBeNull();
    }
  });
  it('15단까지는 된다', () => {
    expect(tryLimit(head.text + '\n15단: 짧은뜨기 6코 (6코)', parts, head.id)).toBeNull();
  });
});
