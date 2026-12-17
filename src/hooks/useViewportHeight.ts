'use client';

import { useEffect } from 'react';

/** 휴대폰 자판이 올라오면 보이는 높이를 --vvh 로 알린다 (입력 줄 · 기호 줄이 자판 위에 남게) */
export function useViewportHeight() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const set = () => document.documentElement.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
    set();
    vv.addEventListener('resize', set);
    return () => vv.removeEventListener('resize', set);
  }, []);
}
