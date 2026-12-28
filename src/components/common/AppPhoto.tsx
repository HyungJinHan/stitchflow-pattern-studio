'use client';

import { useTranslations } from 'next-intl';
import { BrokenPhoto, PhotoImg } from './PhotoImg';
import sk from '@/components/feedback/Skeleton.module.css';
import styles from './AppPhoto.module.css';

/** 뜨개노트의 완성 사진 — 받는 동안은 흐린 막대, 못 불러오면 한 코가 빠진 액자. emptyStyle: 사진이 없는 동안의 자리 크기 */
export function AppPhoto({ emptyStyle, ...img }: { emptyStyle?: React.CSSProperties } & React.ImgHTMLAttributes<HTMLImageElement>) {
  const t = useTranslations('photo');
  return <PhotoImg {...img} loadingClass={sk.photo} loadingStyle={emptyStyle} broken={<BrokenPhoto text={t('broken')} alt={img.alt} className={styles.broken} style={emptyStyle} Art={StitchFrame} Small={StitchFrameSmall} />} />;
}

/** 액자를 두른 짧은뜨기(×) 자리 [x, y] — 오른쪽 위 한 코(84, 22)는 빠져 있다 */
const STITCHES = [
  ...Array.from({ length: 7 }, (_, i) => [12 + i * 12, 10]),
  ...Array.from({ length: 7 }, (_, i) => [12 + i * 12, 70]),
  ...Array.from({ length: 4 }, (_, i) => [12, 22 + i * 12]),
  ...Array.from({ length: 3 }, (_, i) => [84, 34 + i * 12]),
];

function StitchFrame({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 96 80" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path stroke="var(--stitch)" strokeWidth="2.4" d={STITCHES.map(([x, y]) => `M${x - 3} ${y - 3}l6 6M${x + 3} ${y - 3}l-6 6`).join('')} />
      <circle cx="84" cy="22" r="5.4" stroke="var(--missing)" strokeWidth="2.2" strokeDasharray="3 2.6" />
      <circle cx="34" cy="31" r="4.5" stroke="var(--stitch)" strokeWidth="2.6" />
      <path d="M25 56 L39 42 L47 50 L58 37 L71 51" stroke="var(--stitch)" strokeWidth="2.6" />
    </svg>
  );
}

function StitchFrameSmall({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M41 21 V37 a5 5 0 0 1 -5 5 H11 a5 5 0 0 1 -5 -5 V12 a5 5 0 0 1 5 -5 H27" stroke="var(--stitch)" strokeWidth="3.2" />
      <path d="M11 36 L20 26 L26 32 L31 27 L37 34" stroke="var(--stitch)" strokeWidth="3" />
      <circle cx="39" cy="9" r="5.6" stroke="var(--missing)" strokeWidth="2.6" strokeDasharray="3.4 2.6" />
    </svg>
  );
}
