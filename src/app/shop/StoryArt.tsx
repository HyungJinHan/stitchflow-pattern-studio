'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './shop.module.css';

const XS = Array.from({ length: 8 }, (_, i) => 312 + i * 22);
const ROWS = [276, 252, 228, 204, 180];
const delay = (s: number) => ({ animationDelay: `${s.toFixed(2)}s` });

/**
 * 공방 이야기 그림 — «실 한 타래에서 시작해요» 를 그림으로.
 * 실타래가 굴러 와 실이 풀리고 → 사슬 한 줄 → 짧은뜨기(×) 다섯 단 → 손잡이까지 떠서 가방 하나가 된다 (약 7초, 한 번).
 * 화면을 내려 이 칸이 보일 때 시작한다. 다 뜬 뒤에는 실타래 · 코바늘만 아주 천천히 흔들린다.
 * 그림을 누르면 살짝 사라졌다가 처음부터 다시 뜬다.
 */
export function StoryArt() {
  const ref = useRef<SVGSVGElement>(null);
  const [go, setGo] = useState(false);
  // 다시 뜨기 — 사라지는 중(out)이면 누름을 무시, run 이 바뀌면 그림을 새로 그려 움직임이 처음부터
  const [out, setOut] = useState(false);
  const [run, setRun] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const replay = () => {
    if (!go || out) return;
    setOut(true);
    timer.current = setTimeout(() => {
      setRun((n) => n + 1);
      setOut(false);
    }, 450);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setGo(true);
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setGo(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <svg key={run} ref={ref} className={`${styles.art} ${go ? styles.artGo : ''} ${out ? styles.artOut : ''}`} viewBox="0 0 540 400" aria-hidden onClick={replay}>
      <ellipse cx="270" cy="352" rx="240" ry="16" className={styles.artShadow} />
      <path className={styles.artThread} d="M168 262 C 220 340, 262 330, 300 302" />
      <rect className={styles.artBag} x="296" y="164" width="186" height="152" rx="22" />
      {XS.map((x, i) => (
        <ellipse key={x} className={styles.artChain} style={delay(2 + i * 0.12)} cx={x} cy="300" rx="10" ry="6" />
      ))}
      {ROWS.map((y, r) =>
        XS.map((x, i) => (
          <g key={`${y}-${x}`} className={styles.artSc} style={delay(3.1 + r * 0.55 + i * 0.05)}>
            <line x1={x - 6} y1={y - 6} x2={x + 6} y2={y + 6} />
            <line x1={x + 6} y1={y - 6} x2={x - 6} y2={y + 6} />
          </g>
        )),
      )}
      <path className={styles.artHandle} d="M330 166 C 334 92, 444 92, 448 166" />
      <g className={styles.artHook}>
        <path d="M470 214 L 520 132" className={styles.artHookBody} />
        <path d="M520 132 q 9 -10 2 -15 q -7 -3 -9 5" className={styles.artHookTip} />
      </g>
      <g className={styles.artBall}>
        <circle cx="110" cy="276" r="74" className={styles.yBody} />
        <g className={styles.artBallLine}>
          <path d="M50 256 C 84 230, 136 230, 170 258" />
          <path d="M42 280 C 84 250, 142 250, 182 284" />
          <path d="M50 304 C 92 276, 142 280, 172 312" />
          <path d="M78 214 C 64 256, 70 310, 96 346" />
          <path d="M106 204 C 92 250, 98 306, 124 350" />
        </g>
      </g>
      <text className={`${styles.artLabel} ${styles.artL1}`} x="110" y="384">
        실 한 타래
      </text>
      <text className={`${styles.artLabel} ${styles.artL2}`} x="230" y="344">
        한 코씩
      </text>
      <text className={`${styles.artLabel} ${styles.artL3}`} x="389" y="344">
        작품 하나
      </text>
    </svg>
  );
}
