'use client';

import { useEffect } from 'react';

/** active 일 때 Esc 를 누르면 onEscape. 열린 창(작성법 등)이 있으면 그 창이 Esc 를 받는다 */
export function useEscapeKey(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('[role="dialog"]')) return;
      onEscape();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);
}
