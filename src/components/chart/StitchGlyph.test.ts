import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { BuiltinId, CustomSymbol } from '@/lib/crochet/types';
import { CustomGlyph, StitchGlyph } from './StitchGlyph';

const mk = (parts: CustomSymbol['parts']): CustomSymbol => ({ id: 'u_test', name: '시험', short: '시험', kind: 'parts', consume: 1, produce: 1, height: 3, group: '', parts });
const html = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement('svg', null, el));

describe('내 기호 크기 · 굵기 (12-21)', () => {
  it('100% 조각 하나짜리 내 기호는 같은 높이의 앱 기호와 똑같이 그린다', () => {
    const syms: BuiltinId[] = ['sc', 'hdc', 'dc', 'tr', 'fpdc', 'inc', 'dc_inc'];
    for (const sym of syms) {
      for (const h of [16, 20, 24, 40]) {
        const custom = html(createElement(CustomGlyph, { symbol: mk([{ sym, x: 0, y: 0, rot: 0, scale: 1 }]), h }));
        const builtin = renderToStaticMarkup(createElement(StitchGlyph, { sym, h }));
        expect(custom, `${sym} h=${h}`).toContain(builtin);
      }
    }
  });

  it('조각을 키워도 선 굵기는 앱 기호와 같다', () => {
    const out = html(createElement(CustomGlyph, { symbol: mk([{ sym: 'dc', x: 0, y: 0, rot: 0, scale: 1.5 }]), h: 26 }));
    const scale = Number(out.match(/scale\(([\d.]+) [\d.]+\)/)?.[1]);
    const widths = [...out.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => Math.round(Number(m[1]) * scale * 100) / 100);
    expect(new Set(widths)).toEqual(new Set([1.7]));
  });

  it('조각을 옆으로 멀리 붙여도 높이는 같다 (기호마다 따로 줄이지 않는다)', () => {
    const near = html(createElement(CustomGlyph, { symbol: mk([{ sym: 'dc', x: -4, y: 0, rot: 0, scale: 1 }, { sym: 'ch', n: 3, x: 3, y: -3, rot: 0, scale: 1 }]), h: 24 }));
    const far = html(createElement(CustomGlyph, { symbol: mk([{ sym: 'dc', x: -4, y: 0, rot: 0, scale: 1 }, { sym: 'ch', n: 3, x: 9, y: -3, rot: 0, scale: 1 }]), h: 24 }));
    const dcOf = (s: string) => s.match(/<line[^>]*y1="12"[^>]*y2="-12"/)?.[0];
    expect(dcOf(near)).toBeTruthy();
    expect(dcOf(far)).toBe(dcOf(near));
  });
});
