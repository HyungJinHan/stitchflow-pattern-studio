'use client';

import { useEffect, type RefObject } from 'react';

/** 글을 쓰는 곳이면 스페이스를 그대로 둔다 */
const editable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName));

/**
 * 도식 영역 잡고 옮기기 (12-18 형진님): 휠 버튼을 누른 채 끌거나, 스페이스를 누른 채 왼쪽 클릭으로 끈다.
 * 영역의 스크롤 위치를 바꾸는 것뿐이라 도안은 그대로. 끄는 동안 기호 놓기 · 클릭은 막는다.
 * 커서는 data-pan(ready · grab)으로 CSS 가 바꾼다. 윈도우 크롬의 휠 클릭 자동 스크롤도 여기서는 막는다.
 */
export function usePanDrag(ref: RefObject<HTMLElement | null>, deps: unknown[]) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let over = false;
    let space = false;
    let drag: { id: number; x: number; y: number; left: number; top: number; moved: boolean } | null = null;
    let swallowClick = false;
    const mark = () => {
      if (drag) el.dataset.pan = 'grab';
      else if (space && over) el.dataset.pan = 'ready';
      else delete el.dataset.pan;
    };

    const down = (e: PointerEvent) => {
      if (!(e.button === 1 || (e.button === 0 && space))) return;
      e.preventDefault();
      e.stopPropagation(); // 끌어 옮기기 등 도식의 누르기 동작보다 먼저
      el.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
      mark();
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      el.scrollLeft = drag.left - dx;
      el.scrollTop = drag.top - dy;
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      swallowClick = drag.moved || space;
      drag = null;
      mark();
    };
    // 끈 뒤 따라오는 클릭(기호 순환 등)은 버린다
    const click = (e: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
    };
    // 휠 클릭 자동 스크롤(윈도우) · 휠 클릭 붙여넣기(리눅스) 막기
    const mouseDown = (e: MouseEvent) => {
      if (e.button === 1) e.preventDefault();
    };
    const enter = () => {
      over = true;
      mark();
    };
    const leave = () => {
      over = false;
      mark();
    };
    const keyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !over || editable(e.target)) return;
      e.preventDefault(); // 페이지가 내려가지 않게
      if (!space) {
        space = true;
        mark();
      }
    };
    const keyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      space = false;
      mark();
    };
    const blur = () => {
      space = false;
      mark();
    };

    el.addEventListener('pointerdown', down, true);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true);
    el.addEventListener('mousedown', mouseDown);
    el.addEventListener('auxclick', click, true);
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', blur);
    return () => {
      el.removeEventListener('pointerdown', down, true);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true);
      el.removeEventListener('mousedown', mouseDown);
      el.removeEventListener('auxclick', click, true);
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
      delete el.dataset.pan;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
