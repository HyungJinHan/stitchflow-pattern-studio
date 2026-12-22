'use client';

import { Moon, Sun } from 'lucide-react';
import styles from './shop.module.css';

/** 방문 동안 고른 낮 · 밤을 기억하는 자리 (탭을 닫으면 다시 시간대로) */
export const SHOP_MODE_KEY = 'monic:shop-mode';

/**
 * 해 · 달 버튼 — 지금 모습을 반대로 바꾼다. 낮이면 달, 밤이면 해가 보인다.
 * 상태를 따로 들지 않고 <html data-shop> 하나만 바꿔서, 화면 그림 · 글이 CSS 로 함께 바뀐다.
 */
export function ShopMode() {
  const flip = () => {
    const next = document.documentElement.dataset.shop === 'night' ? 'day' : 'night';
    document.documentElement.dataset.shop = next;
    try {
      sessionStorage.setItem(SHOP_MODE_KEY, next);
    } catch {}
  };
  return (
    <button type="button" className={styles.mode} onClick={flip} aria-label="낮 · 밤 화면 바꾸기" title="낮 · 밤 화면 바꾸기">
      <Moon className={styles.dayOnly} aria-hidden />
      <Sun className={styles.nightOnly} aria-hidden />
    </button>
  );
}
