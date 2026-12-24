'use client';

import { useState } from 'react';
import styles from './shop.module.css';

/**
 * 공방 사이트 사진 — 받는 동안 사진 칸에 반짝이는 빛(스켈레톤)을 보이고, 다 받으면 부드럽게 나타난다.
 * 이미 받아 둔 사진(브라우저 캐시)은 ref 에서 바로 다 받은 것으로 본다. 못 받으면 칸 색만 남긴다.
 */
export function ShopPhoto({ src, alt, className, lazy = false, style }: { src: string; alt: string; className?: string; lazy?: boolean; style?: React.CSSProperties }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && <span className={styles.shimmer} aria-hidden />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={(el) => {
          if (el?.complete && el.naturalWidth > 0 && !loaded) setLoaded(true);
        }}
        className={`${className ?? ''} ${styles.fadeIn}`}
        data-loaded={loaded || undefined}
        style={style}
        src={src}
        alt={alt}
        loading={lazy ? 'lazy' : undefined}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </>
  );
}
