'use client';

import { useCallback, useEffect, useState } from 'react';
import { writeStored } from '@/lib/client/storage';

export const THEME_KEY = 'stitchflow:theme';

/**
 * 테마를 html 에 붙인다. color-scheme 이 바뀌면 맥 크롬 등은 꾸민 스크롤바 대신 기본 스크롤바를 그리다가
 * 스크롤해야 돌아오므로, 스크롤바 폭을 한 번 0 으로 접었다 펴서 바로 다시 그리게 한다 (같은 순간이라 깜빡이지 않는다).
 */
function applyTheme(next: 'light' | 'dark') {
  const root = document.documentElement;
  root.dataset.theme = next;
  root.classList.add('scrollbar-refresh');
  void root.offsetWidth;
  root.classList.remove('scrollbar-refresh');
}

/** 라이트/다크 테마. 초기값은 layout 의 인라인 스크립트가 깜빡임 없이 적용한다. */
export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      writeStored(THEME_KEY, next);
      return next;
    });
  }, []);

  return { theme, toggle };
}
