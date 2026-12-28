'use client';

import { BrokenPhoto, PhotoImg } from '@/components/common/PhotoImg';
import styles from './ShopImg.module.css';

interface BrokenLook {
  /** day 늘 낮 색(관리 페이지) · dark 늘 어두운 색(크게 보기) · clear 칸 색을 그대로 둠 */
  tone?: 'day' | 'dark' | 'clear';
  brokenClass?: string;
  brokenStyle?: React.CSSProperties;
}

/** 사진을 못 불러온 자리 — 실로 두른 액자의 한 귀퉁이가 풀려 실타래로 이어진다 */
export function ShopBroken({ alt, tone, brokenClass = '', brokenStyle }: BrokenLook & { alt?: string }) {
  return <BrokenPhoto text="사진을 불러오지 못했어요" alt={alt} className={`${styles.broken} ${tone ? styles[tone] : ''} ${brokenClass}`} style={brokenStyle} Art={YarnFrame} />;
}

/** 공방 사이트 · 관리 페이지의 사진 */
export function ShopImg({ tone, brokenClass, brokenStyle, ...img }: BrokenLook & React.ImgHTMLAttributes<HTMLImageElement>) {
  return <PhotoImg {...img} broken={<ShopBroken alt={img.alt} tone={tone} brokenClass={brokenClass} brokenStyle={brokenStyle} />} />;
}

function YarnFrame({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 96 80" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M50 66 H18 a9 9 0 0 1 -9 -9 V17 a9 9 0 0 1 9 -9 H70 a9 9 0 0 1 9 9 V36" stroke="var(--yarn)" strokeWidth="4" />
      <path d="M50 66 C 57 66, 60 61, 56 58 C 51 55, 48 62, 54 67 C 59 71, 64 70, 68 68" stroke="var(--yarn)" strokeWidth="3" />
      <circle cx="28" cy="25" r="5" stroke="var(--deco)" strokeWidth="3" />
      <path d="M18 53 L34 38 L43 46 L55 33 L66 43" stroke="var(--deco)" strokeWidth="3" />
      <g transform="translate(63 45) scale(.29)">
      <circle cx="50" cy="50" r="44" fill="var(--yarn)" />
      <g fill="none" stroke="var(--yarnLine)" strokeWidth="7" strokeLinecap="round">
      <path d="M14 38 C 34 22, 66 22, 86 40" />
      <path d="M10 54 C 34 36, 70 36, 92 56" />
      <path d="M30 14 C 22 40, 26 70, 42 92" />
      </g>
      </g>
    </svg>
  );
}
