import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CustomSymbol } from '@/lib/crochet/types';
import { CustomGlyph, CustomPartGlyph } from './StitchGlyph';

const mk = (parts: CustomSymbol['parts']): CustomSymbol => ({ id: 'u_test', name: '시험', short: '시험', kind: 'parts', consume: 1, produce: 1, height: 3, group: '', parts });
const html = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement('svg', null, el));
const outer = (s: string) => Number(s.match(/<g transform="scale\(([\d.]+)\)">/)?.[1]);

describe('내 기호 도식 그림 (12-21)', () => {
  it('도식에서도 만들기 창의 모양 그대로 (조각 그림은 같고 바깥 배율만 다르다)', () => {
    const sym = mk([{ sym: 'dc', x: -3, y: 1, rot: -15, scale: 1 }, { sym: 'ch', n: 3, x: 5, y: -4, rot: 0, scale: 1 }]);
    const canvas = sym.parts.map((part) => renderToStaticMarkup(createElement(CustomPartGlyph, { part, ws: 1 / (40 / 18) }))).join('');
    const chart = html(createElement(CustomGlyph, { symbol: sym, h: 40 }));
    expect(chart).toContain(canvas);
    expect(outer(chart)).toBeCloseTo(40 / 18);
  });

  it('조각을 옆으로 멀리 붙여도 기호마다 따로 줄이지 않는다', () => {
    const near = mk([{ sym: 'dc', x: -4, y: 0, rot: -15, scale: 1 }, { sym: 'ch', n: 3, x: 3, y: -3, rot: 0, scale: 1 }]);
    const far = mk([{ sym: 'dc', x: -6, y: 0, rot: -15, scale: 1 }, { sym: 'ch', n: 3, x: 10, y: -3, rot: 0, scale: 1 }]);
    expect(outer(html(createElement(CustomGlyph, { symbol: far, h: 24 })))).toBe(outer(html(createElement(CustomGlyph, { symbol: near, h: 24 }))));
  });

  it('도식에서 크게 그리거나 조각을 키워도 선 굵기는 앱 기호와 같다', () => {
    const sym = mk([{ sym: 'dc', x: 0, y: 0, rot: 0, scale: 1.5 }]);
    for (const h of [18, 26, 40]) {
      const out = html(createElement(CustomGlyph, { symbol: sym, h }));
      const inner = Number(out.match(/rotate\(-?[\d.]+\) scale\(-?([\d.]+) [\d.]+\)/)?.[1]);
      const seen = [...out.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => Math.round(Number(m[1]) * outer(out) * inner * 100) / 100);
      expect(new Set(seen)).toEqual(new Set([1.7]));
    }
  });
});
