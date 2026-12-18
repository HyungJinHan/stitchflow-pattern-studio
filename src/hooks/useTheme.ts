'use client';

import { useCallback, useEffect, useState } from 'react';
import { writeStored } from '@/lib/client/storage';

export const THEME_KEY = 'stitchflow:theme';

/** 지금 스크롤바가 보이는 곳 (페이지 + 안쪽 패널 · 도식 SVG 속은 건너뛴다) */
function scrollers(): Element[] {
  const out: Element[] = [];
  const page = document.scrollingElement;
  if (page && page.scrollHeight > page.clientHeight) out.push(page);
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n instanceof SVGElement ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n as HTMLElement;
    if (el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth) continue;
    const { overflowX, overflowY } = getComputedStyle(el);
    if (/auto|scroll/.test(overflowX + overflowY)) out.push(el);
  }
  return out;
}

/**
 * 테마를 html 에 붙인다.
 * color-scheme 이 바뀌면 맥 크롬은 꾸민 스크롤바의 투명한 길을 회색으로 칠한 채 두다가 스크롤해야 다시 그린다 (12-18 형진님 영상).
 * 그래서 스크롤바가 있는 곳마다 다음 프레임에 1px 움직였다가 그다음 프레임에 제자리로 돌려 다시 그리게 한다.
 */
function applyTheme(next: 'light' | 'dark') {
  document.documentElement.dataset.theme = next;
  requestAnimationFrame(() => {
    // 세로로 넘치면 위아래로, 가로로만 넘치면 좌우로 1px
    const nudge = (n: number) => (n > 0 ? n - 1 : n + 1);
    const moved = scrollers().map((el) => {
      const { scrollTop: top, scrollLeft: left } = el;
      if (el.scrollHeight > el.clientHeight) el.scrollTo({ top: nudge(top), behavior: 'instant' });
      else el.scrollTo({ left: nudge(left), behavior: 'instant' });
      return [el, top, left] as const;
    });
    requestAnimationFrame(() => moved.forEach(([el, top, left]) => el.scrollTo({ top, left, behavior: 'instant' })));
  });
}

/** 라이트/다크 테마. 초기값은 layout 의 인라인 스크립트가 깜빡임 없이 적용한다. */
export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

  // 바꾸기는 html 에 붙은 값을 기준으로 (상태 갱신 함수 안에서 하면 개발 모드에서 두 번 돈다)
  const toggle = useCallback(() => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    writeStored(THEME_KEY, next);
    setTheme(next);
  }, []);

  return { theme, toggle };
}
