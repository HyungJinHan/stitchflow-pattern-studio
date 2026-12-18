'use client';

import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { writeStored } from '@/lib/client/storage';

export const THEME_KEY = 'stitchflow:theme';

/** 라이트/다크 테마. 초기값은 layout 의 인라인 스크립트가 깜빡임 없이 적용한다. */
export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

  const toggle = useCallback(() => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      // 새 화면을 찍기 전에 버튼 아이콘 등도 바로 바꿔 둔다
      flushSync(() => setTheme(next));
    };
    writeStored(THEME_KEY, next);
    // 이전 화면을 찍어 두고 서서히 사라지게 한다 (실제 색은 한 번에 바뀌어 맥 크롬 스크롤바 길에 중간색이 남지 않는다).
    // 지원하지 않는 브라우저 · 동작 줄이기를 켠 분은 바로 바꾼다.
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) apply();
    else document.startViewTransition(apply);
  }, []);

  return { theme, toggle };
}
