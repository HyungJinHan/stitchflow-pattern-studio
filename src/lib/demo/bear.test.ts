import { describe, expect, it } from 'vitest';
import { partContext } from '@/lib/crochet/join';
import { parsePattern } from '@/lib/crochet/parser';
import { validatePattern } from '@/lib/crochet/validate';
import { DEMO_PROJECT } from './bear';

describe('체험 예시 곰돌이 인형', () => {
  const parts = DEMO_PROJECT.data.parts;
  it.each(parts.map((p) => [p.name, p] as const))('%s: 경고 없이 모든 단 콧수 통과', (_, part) => {
    const parsed = parsePattern(part.text, partContext(parts, part.id));
    expect(parsed.warnings).toEqual([]);
    const report = validatePattern(parsed, { shape: part.shape, join: part.join, flatDir: part.flatDir });
    expect(report.rounds.every((r) => r.status === 'ok')).toBe(true);
  });
  it('처음 여는 파츠가 있다', () => {
    expect(parts.some((p) => p.id === DEMO_PROJECT.data.activePartId)).toBe(true);
  });
});
