'use client';

import { useEffect, useRef } from 'react';
import styles from './shop.module.css';

/** 실타래 그림 (첫 화면 · 로딩 표시가 같이 쓴다) */
export function Ball({ className }: { className?: string }) {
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

/** 로딩 표시 — 실타래가 옆으로 구르며 지나온 자리에 실이 풀린다 */
export function ShopLoader() {
  return (
    <svg className={styles.loadYarn} viewBox="0 0 220 96" aria-hidden>
      <path className={styles.loadTail} d="M35 82 C 28 82, 24 77, 17 79 C 11 81, 12 87, 6 86" />
      <path className={styles.loadThread} pathLength={150} d="M35 82 c 12 -3 18 -2 30 0 s 20 2.5 32 0 s 20 -3 30 -.5 s 20 2.5 32 .5 s 18 -1.5 26 0" />
      <g className={styles.loadRoll}>
        <g transform="translate(5.45 26.75) scale(.591)">
          <Ball className={styles.loadTurn} />
        </g>
      </g>
    </svg>
  );
}

/**
 * 공방 사이트의 없는 주소 · 오류 화면 그림.
 * lost: 실타래가 멈춰 서 있고 실 끝이 화면 밖으로 흘러 나가 있다 (찾는 작품이 없다).
 * tangled: 실이 엉켜 있다 (화면을 그리다 문제가 생겼다).
 */
export function OopsArt({ kind }: { kind: 'lost' | 'tangled' }) {
  return (
    <svg className={styles.oopsArt} viewBox="0 0 240 140" aria-hidden>
      {kind === 'lost' ? (
        <>
          {/* 실타래가 오른쪽에서 굴러 들어와 멈추고, 지나온 자리에 실이 남는다 (실은 끝에서부터 실타래 쪽으로 그려진다) */}
          <path className={`${styles.oopsThread} ${styles.oopsTrail}`} pathLength={1} d="M80 108 C 120 124, 150 96, 178 108 S 220 126, 236 104" />
          <g transform="translate(30 50) scale(.68)">
            <g className={styles.oopsRoll}>
              <Ball className={styles.oopsBall} />
            </g>
          </g>
        </>
      ) : (
        <>
          <path
            className={styles.oopsThread}
            pathLength={1}
            d="M8 112 C 40 116, 60 100, 84 100 C 120 100, 128 58, 104 54 C 78 50, 84 96, 120 92 C 158 88, 150 44, 128 46 C 104 48, 116 90, 150 84 C 180 78, 176 40, 152 44 C 132 48, 146 82, 176 104 C 196 118, 220 112, 234 106"
          />
          <g transform="translate(-6 74) scale(.46)">
            <Ball className={styles.oopsBall} />
          </g>
        </>
      )}
    </svg>
  );
}
