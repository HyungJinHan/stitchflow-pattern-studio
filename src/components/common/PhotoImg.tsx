'use client';

import { useState } from 'react';
import styles from './PhotoImg.module.css';

interface Props extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** 못 불러왔을 때 브라우저의 깨진 그림 표시 대신 보일 것 (null 이면 자리를 비운다) */
  broken: React.ReactNode;
  /** 받는 동안의 모양 (흐린 막대) */
  loadingClass?: string;
  loadingStyle?: React.CSSProperties;
}

/** 사진 — 받는 동안과 못 불러왔을 때의 자리를 챙긴다 */
export function PhotoImg({ broken, loadingClass, loadingStyle, ...img }: Props) {
  // 받은 · 못 받은 주소를 기억한다 — 다른 사진으로 바뀌면 저절로 처음부터 다시 한다
  const [failed, setFailed] = useState<unknown>(null);
  const [loaded, setLoaded] = useState<unknown>(null);
  if (failed !== null && failed === img.src) return broken;
  const waiting = !!loadingClass && loaded !== img.src;
  return (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img
      {...img}
      className={waiting ? `${img.className ?? ''} ${loadingClass}` : img.className}
      style={waiting ? { ...img.style, ...loadingStyle } : img.style}
      ref={(el) => {
        // 서버에서 그린 <img> 는 React 가 이벤트를 붙이기 전에 이미 끝났을 수 있다
        if (isBroken(el)) setFailed(img.src);
        else if (el?.complete && el.naturalWidth > 0) setLoaded(img.src);
      }}
      onLoad={() => setLoaded(img.src)}
      onError={() => setFailed(img.src)}
    />
  );
}

/** 이미 받기를 마쳤는데 그림이 없는가 (아직 받는 중이면 아니다) */
export const isBroken = (el: HTMLImageElement | null) => !!el && el.complete && !!el.currentSrc && el.naturalWidth === 0;

interface BrokenProps {
  text: string;
  /** 무엇의 사진이었는지 (화면을 읽어 주는 기능용) */
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  Art: React.ComponentType<{ className?: string }>;
  /** 아주 작은 칸에 대신 그릴 단순한 그림 */
  Small?: React.ComponentType<{ className?: string }>;
}

/** 못 불러온 사진 자리 — 그림 색은 className 이 정한다 (공방 · 뜨개노트가 따로) */
export function BrokenPhoto({ text, alt, className = '', style, Art, Small }: BrokenProps) {
  return (
    <span className={`${styles.box} ${className}`} style={style} role="img" aria-label={alt ? `${alt}: ${text}` : text}>
      <span className={styles.in}>
        <Art className={styles.art} />
        {Small && <Small className={styles.small} />}
        <span className={styles.text}>{text}</span>
      </span>
    </span>
  );
}
