'use client';

import { useEffect, useRef } from 'react';
import styles from './shop.module.css';

/** 실타래 그림 (첫 화면 · 로딩 표시가 같이 쓴다) */
function Ball({ className }: { className?: string }) {
  return (
    <g className={className}>
      <circle cx="50" cy="50" r="44" className={styles.yBody} />
      <g className={styles.yLine}>
        <path d="M14 38 C 34 22, 66 22, 86 40" />
        <path d="M10 52 C 34 34, 70 34, 92 54" />
        <path d="M14 66 C 38 48, 70 50, 88 70" />
        <path d="M30 14 C 22 40, 26 70, 42 92" />
        <path d="M46 8 C 38 36, 42 68, 58 94" />
      </g>
    </g>
  );
}

/** 밤 첫 화면의 별 — 사진 묶음 위에 흩어져 반짝인다 [x, y, 반짝이는 때(초)] (사진 묶음 크기에 맞춰 늘어나는 좌표) */
const STARS: [number, number, number][] = [
  [30, 22, 0],
  [150, 10, 0.8],
  [255, 60, 1.6],
  [340, 18, 0.4],
  [70, 250, 1.2],
  [300, 290, 2],
  [205, 165, 0.6],
];
const star = ([x, y]: [number, number, number]) =>
  `M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6} Z`;

/**
 * 첫 화면 꾸밈.
 * 낮: 실타래가 사진 칸 아래를 따라 왼쪽으로 굴러가고, 지나온 자리에 실이 같은 빠르기로 풀려 남는다.
 * 밤: 실타래가 크림색 «달» 이 되어 실에 매달려 천천히 흔들리고, 둘레에 별이 반짝인다.
 */
export function HeroDeco() {
  // 실이 지나갈 자리가 화면에 다 보일 때 실타래가 구르기 시작한다 — 휴대폰은 그 자리가 첫 화면 아래에 있어, 바로 굴리면 내려왔을 땐 이미 끝나 있다
  const mark = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const strip = mark.current;
    const box = strip?.parentElement;
    if (!strip || !box) return;
    const go = () => box.setAttribute('data-go', '');
    if (typeof IntersectionObserver === 'undefined') return go();
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          go();
          io.disconnect();
        }
      },
      { threshold: 0.95 },
    );
    io.observe(strip);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <svg ref={mark} className={`${styles.thread} ${styles.dayOnly}`} viewBox="0 0 440 80" preserveAspectRatio="none" aria-hidden>
        <path pathLength={1} d="M440 50 C 370 80, 300 40, 220 62 S 90 80, 4 46" />
      </svg>
      <svg className={`${styles.yarn} ${styles.dayOnly}`} viewBox="0 0 100 100" aria-hidden>
        <Ball />
      </svg>
      <svg className={`${styles.stars} ${styles.nightOnly}`} viewBox="0 0 360 312" preserveAspectRatio="none" aria-hidden>
        {STARS.map((s) => (
          <path key={`${s[0]}-${s[1]}`} className={styles.star} style={{ animationDelay: `${s[2]}s` }} d={star(s)} />
        ))}
      </svg>
      <svg className={`${styles.moon} ${styles.nightOnly}`} viewBox="0 0 110 230" aria-hidden>
        <line x1="55" y1="0" x2="55" y2="125" />
        <circle className={styles.moonGlow} cx="55" cy="170" r="60" />
        <g transform="translate(10 125) scale(0.9)">
          <Ball />
        </g>
      </svg>
    </>
  );
}

/** 로딩 표시 — 실타래가 돌면서 실이 감겨 들어간다 */
export function ShopLoader() {
  return (
    <svg className={styles.loadYarn} viewBox="0 0 100 100" aria-hidden>
      <path className={styles.loadWind} d="M-40 88 C -10 70, 20 96, 46 88" />
      <Ball className={styles.loadBall} />
    </svg>
  );
}
