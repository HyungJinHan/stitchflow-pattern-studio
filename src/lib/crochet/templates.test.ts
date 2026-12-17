import { describe, expect, it } from 'vitest';
import { partContext } from './join';
import { parsePattern } from './parser';
import { PROJECT_TEMPLATES, projectFromTemplate } from './templates';
import { projectDataSchema } from '../schemas';
import { validatePattern } from './validate';

describe('첫 도안 바탕 (PROJECT_TEMPLATES)', () => {
  for (const tpl of PROJECT_TEMPLATES) {
    it(`${tpl.key}: 모든 파츠가 경고 없이 읽히고 콧수가 맞는다`, () => {
      const data = projectFromTemplate(tpl.key);
      expect(projectDataSchema.parse(data)).toBeTruthy();
      expect(data.activePartId).toBe(data.parts[0].id);
      for (const part of data.parts) {
        if (!part.text) continue;
        const parsed = parsePattern(part.text, partContext(data.parts, part.id));
        expect(parsed.warnings, part.name).toEqual([]);
        expect(validatePattern(parsed, { shape: part.shape, join: part.join, flatDir: part.flatDir }).ok, part.name).toBe(true);
      }
    });
  }
  it('부를 때마다 새 id', () => {
    const a = projectFromTemplate('doll');
    const b = projectFromTemplate('doll');
    expect(a.parts[0].id).not.toBe(b.parts[0].id);
  });
});
