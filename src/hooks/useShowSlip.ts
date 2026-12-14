'use client';

import { useCallback, useEffect, useState } from 'react';

const KEY = 'stitchflow:showSlip';

/**
 * 도안에 단 마무리 빼뜨기(●)를 그릴지 — 이 기기에 저장되는 보기 설정 (기본 켜짐).
 * 편집 화면 · 도안 저장(PNG · PDF · SVG) · 도안 출력에 똑같이 적용된다.
 */
export function useShowSlip() {
  const [show, setShow] = useState(true);

  useEffect(() => {
    setShow(localStorage.getItem(KEY) !== 'false');
  }, []);

  const set = useCallback((next: boolean) => {
    setShow(next);
    localStorage.setItem(KEY, String(next));
  }, []);

  return [show, set] as const;
}
