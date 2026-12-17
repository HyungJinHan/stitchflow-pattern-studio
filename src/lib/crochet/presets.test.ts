import { describe, expect, it } from 'vitest';
import { parsePattern } from './parser';
import { PRESETS } from './presets';
import { validatePattern } from './validate';

describe('시작 예시 (PRESETS)', () => {
  for (const [key, p] of Object.entries(PRESETS)) {
    it(`${key}: 경고 없이 읽히고 콧수가 맞는다`, () => {
      const parsed = parsePattern(p.text);
      expect(parsed.warnings).toEqual([]);
      expect(parsed.rounds.length).toBeGreaterThan(0);
      expect(validatePattern(parsed, { shape: p.shape, join: p.join, flatDir: p.flatDir }).ok).toBe(true);
    });
  }
});
