'use client';

import { useSyncExternalStore } from 'react';

/** 세로 태블릿 — Studio.module.css 의 태블릿 구간과 같게 맞춘다 */
export const TABLET_QUERY = '(min-width: 700px) and (max-width: 900px)';

/** CSS 미디어 조건이 맞는지 (서버에서는 false) */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
