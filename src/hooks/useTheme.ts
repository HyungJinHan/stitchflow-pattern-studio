'use client';

import { useCallback, useEffect, useState } from 'react';
import { writeStored } from '@/lib/client/storage';

export const THEME_KEY = 'stitchflow:theme';

/** 라이트/다크 테마. 초기값은 layout 의 인라인 스크립트가 깜빡임 없이 적용한다. */
export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      writeStored(THEME_KEY, next);
      return next;
    });
  }, []);

  return { theme, toggle };
}
