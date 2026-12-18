'use client';

import { useEffect, useRef, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { zoomPinch } from '@/lib/client/zoom';

const gap = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

/**
 * 폰 · 태블릿에서 도식 위 두 손가락 벌리기 · 오므리기 (12-18 형진님): 화면 전체 대신 도식 배율만 바꾼다.
 * 두 손가락일 때만 브라우저 기본 동작(화면 확대)을 막고, 한 손가락 스크롤은 그대로 둔다.
 */
export function usePinchZoom(ref: RefObject<HTMLElement | null>, zoom: number, setZoom: Dispatch<SetStateAction<number>>, deps: unknown[]) {
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { d: number; z: number } | null = null;

    const touchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) start = { d: gap(e.touches), z: zoomRef.current };
    };
    const touchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !start || !start.d) return;
      e.preventDefault();
      const next = zoomPinch(start.z, gap(e.touches) / start.d);
      setZoom(next);
    };
    const touchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) start = null;
    };
    // 사파리 전용 제스처 이벤트 — 화면 확대를 막는다
    const gesture = (e: Event) => e.preventDefault();

    el.addEventListener('touchstart', touchStart, { passive: true });
    el.addEventListener('touchmove', touchMove, { passive: false });
    el.addEventListener('touchend', touchEnd);
    el.addEventListener('touchcancel', touchEnd);
    el.addEventListener('gesturestart', gesture);
    el.addEventListener('gesturechange', gesture);
    return () => {
      el.removeEventListener('touchstart', touchStart);
      el.removeEventListener('touchmove', touchMove);
      el.removeEventListener('touchend', touchEnd);
      el.removeEventListener('touchcancel', touchEnd);
      el.removeEventListener('gesturestart', gesture);
      el.removeEventListener('gesturechange', gesture);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
