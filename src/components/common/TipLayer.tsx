'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** 말풍선을 띄울 요소에 붙이는 속성 — 브라우저 기본 title 대신 `data-tip="…"` */
const SEL = '[data-tip]';
const DELAY = 200;
/** 말풍선이 막 닫힌 뒤 이 시간 안에 다른 요소로 옮기면 기다리지 않고 바로 띄운다 (Radix 툴팁과 같은 느낌) */
const SKIP = 300;

interface Tip {
  key: number;
  text: string;
  rect: DOMRect;
}

/**
 * 앱 전체 공통 말풍선 — `data-tip` 이 붙은 요소에 마우스를 올리거나 키보드로 옮겨 가면
 * 요소 아래(자리가 없으면 위)에 «Hint» 와 같은 모양으로 띄운다.
 * SVG 도식의 코처럼 Radix 툴팁을 하나하나 달기 어려운 곳까지 한 가지로 쓴다.
 */
export function TipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; arrow: number; below: boolean } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cur: Element | null = null;
    let timer = 0;
    let shownAt = 0;
    let hiddenAt = 0;
    let open = false;
    let seq = 0;

    const hide = () => {
      window.clearTimeout(timer);
      if (open) hiddenAt = Date.now();
      open = false;
      setTip(null);
    };
    const show = (el: Element) => {
      const text = el.getAttribute('data-tip');
      if (!text) return;
      open = true;
      shownAt = Date.now();
      setTip({ key: ++seq, text, rect: el.getBoundingClientRect() });
    };
    const target = (el: Element | null) => {
      if (el === cur) return;
      cur = el;
      const quick = open || Date.now() - hiddenAt < SKIP;
      hide();
      if (!el) return;
      if (quick) show(el);
      else timer = window.setTimeout(() => cur === el && el.isConnected && show(el), DELAY);
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      target((e.target as Element | null)?.closest?.(SEL) ?? null);
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) target(null);
    };
    // 누르면 닫고, 그 요소를 벗어날 때까지는 다시 띄우지 않는다
    const onDown = () => hide();
    const onFocus = (e: FocusEvent) => {
      const el = e.target as Element | null;
      if (!el?.matches?.(':focus-visible')) return;
      const t = el.closest(SEL);
      if (t) {
        cur = t;
        hide();
        show(t);
      }
    };
    const onBlur = () => {
      cur = null;
      hide();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide();
    const onScroll = () => Date.now() - shownAt > 50 && hide();

    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onBlur);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onBlur);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // 그려진 크기를 재서 화면 안에 들어오게 자리를 잡는다
  useLayoutEffect(() => {
    if (!tip || !box.current) return setPos(null);
    const { width, height } = box.current.getBoundingClientRect();
    const r = tip.rect;
    const gap = 6;
    const cx = r.left + r.width / 2;
    const below = r.bottom + gap + height + 8 <= window.innerHeight || r.top - gap - height < 8;
    const left = Math.min(Math.max(8, cx - width / 2), window.innerWidth - width - 8);
    setPos({
      left,
      top: below ? r.bottom + gap : r.top - gap - height,
      arrow: Math.min(Math.max(10, cx - left), width - 10),
      below,
    });
  }, [tip]);

  if (!tip) return null;
  return createPortal(
    // transition-none: duration 만 주면 transition-property 기본값(all) 때문에 left/top 까지 움직여
    // 화면 왼쪽 위에서 날아오는 것처럼 보였다. 말풍선마다 key 를 바꿔 나타나는 효과만 새로 준다.
    <div
      key={tip.key}
      ref={box}
      role="tooltip"
      data-slot="tip-layer"
      className="pointer-events-none fixed z-[100] w-max max-w-[min(22rem,calc(100vw-16px))] rounded-md bg-foreground px-3 py-1.5 text-xs leading-relaxed whitespace-pre-line text-background transition-none animate-in fade-in-0 zoom-in-95"
      style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: 'hidden' }}
    >
      {tip.text}
      {pos && (
        <span
          aria-hidden
          className="absolute size-2.5 rotate-45 rounded-[2px] bg-foreground"
          style={{ left: pos.arrow - 5, ...(pos.below ? { top: -4 } : { bottom: -4 }) }}
        />
      )}
    </div>,
    document.body,
  );
}
