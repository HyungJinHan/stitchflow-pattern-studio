'use client';
import { useEffect, useRef } from 'react';

/**
 * 뒤로 가기로 창 닫기 — 창이 열려 있는 동안 브라우저 기록에 한 칸을 더해, 뒤로 가기가 페이지를 나가지 않고
 * 맨 위 창부터 닫게 한다. 단추로 닫으면 더해 둔 칸도 함께 뺀다.
 *
 * 기록은 «열린 창 수» 와 «더해 둔 칸 수» 만 맞춘다. 창 하나가 닫히며 다른 것이 바로 생겨도(같은 순간)
 * 칸을 뺐다 더하지 않아, 늦게 도착한 뒤로 가기가 새 창을 닫는 일이 없다.
 */
type Layer = { back: () => void };
const layers: Layer[] = [];
let depth = 0;
/** 우리가 칸을 빼느라 부른 뒤로 가기 (사람이 누른 것이 아님) */
let ours = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function sync() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (ours) return;
    // 칸을 오갈 때 브라우저가 예전 스크롤 자리로 되돌리지 않게
    if (layers.length > depth) {
      history.scrollRestoration = 'manual';
      // Next 가 쓰는 값(history.state)을 그대로 옮긴다 — 없으면 뒤로 갈 때 페이지를 새로 읽는다
      while (depth < layers.length) {
        history.pushState(history.state, '');
        depth++;
      }
    } else if (layers.length < depth) {
      ours = true;
      history.go(layers.length - depth);
    }
  });
}

function onPop() {
  if (ours) {
    ours = false;
    depth = layers.length;
    sync();
  } else if (depth > 0) {
    depth--;
    layers.at(-1)?.back();
    sync();
  }
  if (depth === 0) setTimeout(() => depth === 0 && (history.scrollRestoration = 'auto'));
}

/** active 인 동안 뒤로 가기를 onBack 으로 받는다. bottom 이면 다른 창이 모두 닫힌 뒤에 받는다 */
export function useBackLayer(onBack: () => void, active = true, bottom = false) {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    if (!active) return;
    const layer: Layer = { back: () => latest.current() };
    if (bottom) layers.unshift(layer);
    else layers.push(layer);
    window.addEventListener('popstate', onPop);
    sync();
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      sync();
    };
  }, [active, bottom]);
}
