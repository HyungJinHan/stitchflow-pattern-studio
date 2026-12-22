'use client';

import { useEffect, useState } from 'react';
import { SHOP } from '@/lib/site';
import { shopHome, type ShopHome } from './ShopChrome';
import { ShopOops } from './ShopOops';
import styles from './shop.module.css';

/** 공방 사이트 오류 — 화면을 그리다 문제가 생겼을 때 (뜨개노트 오류 화면 대신) */
export default function ShopError({ error, reset }: { error: unknown; reset: () => void }) {
  // 들어온 주소에 맞춰 공방 첫 화면으로 (monique.co.kr 은 '/', 뜨개노트 주소는 '/shop')
  const [home, setHome] = useState<ShopHome>('/');
  useEffect(() => {
    setHome(shopHome(window.location.host));
    document.title = `잠깐 문제가 생겼어요 · ${SHOP.name}`;
    console.error(error);
  }, [error]);
  return (
    <ShopOops home={home} art="tangled" eyebrow="잠깐만요" title="실이 잠깐 엉켰어요" text="화면을 여는 중에 문제가 생겼어요. 다시 시도해도 안 되면 인스타그램 메시지로 알려 주세요.">
      <button type="button" className={`${styles.btn} ${styles.fill}`} onClick={reset}>
        다시 시도
      </button>
      <a className={`${styles.btn} ${styles.line}`} href={home}>
        첫 화면으로
      </a>
    </ShopOops>
  );
}
