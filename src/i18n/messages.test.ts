import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, LOCALES } from './config';

const load = (l: string) => JSON.parse(readFileSync(join(__dirname, '../messages', `${l}.json`), 'utf8'));
const keys = (o: Record<string, unknown>, pre = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v as Record<string, unknown>, `${pre}${k}.`) : [`${pre}${k}`]));

describe('언어 파일', () => {
  it('모든 언어가 기본 언어(ko)와 같은 키를 가진다 — 언어를 늘릴 때 빠진 문구가 없게', () => {
    const base = keys(load(DEFAULT_LOCALE)).sort();
    for (const l of LOCALES) expect(keys(load(l)).sort()).toEqual(base);
  });
});
