import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CustomSymbol } from '@/lib/crochet/types';
import { CustomGlyph } from './StitchGlyph';

/** 그린 결과의 바깥 배율 × 선 굵기 = 화면에 보이는 굵기 */
function seen(symbol: CustomSymbol, h: number): number[] {
  const html = renderToStaticMarkup(createElement('svg', null, createElement(CustomGlyph, { symbol, h })));
  const outer = Number(html.match(/<g transform="scale\(([\d.]+)\)">/)?.[1] ?? 1);
  const inner = Number(html.match(/scale\(-?([\d.]+) ([\d.]+)\)/)?.[2] ?? 1);
  return [...html.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => Math.round(Number(m[1]) * outer * inner * 100) / 100);
}

describe('내 기호 선 굵기 (12-21)', () => {
  it('도식에서 크게 그리거나 조각을 키워도 앱 기호와 같은 굵기', () => {
    const sym: CustomSymbol = {
      id: 'u_test', name: '시험', short: '시험', kind: 'parts', consume: 1, produce: 1, height: 3, group: '',
      parts: [{ sym: 'dc', x: 0, y: 0, rot: 0, scale: 1.5, flip: false }],
    };
    for (const h of [18, 26, 40]) expect(new Set(seen(sym, h))).toEqual(new Set([1.7]));
  });
});
