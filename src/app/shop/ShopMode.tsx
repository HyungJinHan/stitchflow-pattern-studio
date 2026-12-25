'use client';

import { useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import { currentMode, pickMode, SHOP_MODE_KEY } from '@/lib/shopMode';
import styles from './shop.module.css';

/** 방금 고른 것 — 저장이 막힌 브라우저에서도 이 화면에서는 지킨다 */
let picked: string | null = null;

/** 열어 둔 화면도 7시에 바뀌게 시각을 다시 본다. 다른 창에서 돌아왔을 때와 뒤로 가기로 되살아났을 때도 본다 */
export function ShopClock() {
  useEffect(() => {
    const check = () => {
      let saved = picked;
      try {
        saved = sessionStorage.getItem(SHOP_MODE_KEY) ?? picked;
      } catch {}
      const mode = currentMode(saved, Date.now());
      const root = document.documentElement;
      if (root.dataset.shop !== mode) root.dataset.shop = mode;
    };
    const timer = window.setInterval(check, 15_000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
    };
  }, []);
  return null;
}

/**
 * 해 · 달 버튼 — 지금 모습을 반대로 바꾼다. 낮이면 달, 밤이면 해가 보인다.
 * 고른 것은 다음 7시(아침 또는 저녁)까지 지키고, 그 뒤에는 다시 시각을 따른다.
 * 상태를 따로 들지 않고 <html data-shop> 하나만 바꿔서, 화면 그림 · 글이 CSS 로 함께 바뀐다.
 */
export function ShopMode() {
  const flip = () => {
    const next = document.documentElement.dataset.shop === 'night' ? 'day' : 'night';
    document.documentElement.dataset.shop = next;
    picked = pickMode(next, Date.now());
    try {
      sessionStorage.setItem(SHOP_MODE_KEY, picked);
    } catch {}
  };
  return (
    <button type="button" className={styles.mode} onClick={flip} aria-label="낮 · 밤 화면 바꾸기" title="낮 · 밤 화면 바꾸기">
      <Moon className={styles.dayOnly} aria-hidden />
      <Sun className={styles.nightOnly} aria-hidden />
    </button>
  );
}
