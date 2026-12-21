import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { IconText, LineIcon, hasIconEmoji } from './LineIcon';

describe('이모지 → 선 아이콘', () => {
  it('글 속 이모지를 svg 로 바꾸고 나머지 글은 그대로 둔다', () => {
    const html = renderToStaticMarkup(createElement(IconText, { text: '💡 사이 사슬을 바꾸세요 ⚠️ 주의' }));
    expect(html).not.toMatch(/💡|⚠/);
    expect(html.match(/<svg/g)?.length).toBe(2);
    expect(html).toContain('사이 사슬을 바꾸세요');
  });
  it('이모지가 없으면 글자만', () => {
    expect(renderToStaticMarkup(createElement(IconText, { text: '✓ 콧수 통과' }))).toBe('✓ 콧수 통과');
  });
  it('모르는 글자는 그대로 둔다', () => {
    expect(renderToStaticMarkup(createElement(LineIcon, { e: '✨' }))).toBe('✨');
    expect(hasIconEmoji('🧶 뜨는 중')).toBe(true);
  });
});
