'use client';

import { useEffect, useRef } from 'react';
import { isMac, matchShortcut, type ShortcutId } from '@/lib/client/shortcuts';

/** 글을 쓰는 중인가 (입력칸 · 도안 글 · 선택 상자) */
function isTyping(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
}

/** 작품 화면 단축키 처리 — 키 목록은 lib/client/shortcuts 한 곳에서 정한다 */
export function useShortcutKeys(handlers: Partial<Record<ShortcutId, () => void>>) {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    const mac = isMac(navigator.platform);
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return; // 한글 조합 중
      // 창(모달)이 열려 있으면 그 창이 키를 받는다
      if (document.querySelector('[role=dialog], [role=alertdialog]')) return;
      const s = matchShortcut(e, mac, isTyping(e.target));
      const fn = s && ref.current[s.id];
      if (!fn) return;
      e.preventDefault();
      fn();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
