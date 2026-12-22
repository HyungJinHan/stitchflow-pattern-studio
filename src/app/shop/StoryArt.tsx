'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './shop.module.css';

const XS = Array.from({ length: 8 }, (_, i) => 312 + i * 22);
const ROWS = [276, 252, 228, 204, 180];
const delay = (s: number) => ({ animationDelay: `${s.toFixed(2)}s` });
/** 밤 그림의 목도리 — 한 단씩 (크림 · 테라코타 번갈아) */
const SCARF = Array.from({ length: 9 }, (_, r) => r);

/**
 * 공방 이야기 그림 — «실 한 타래에서 시작해요» 를 그림으로.
 * 실타래가 굴러 와 실이 풀리고 → 사슬 한 줄 → 짧은뜨기(×) 다섯 단 → 손잡이까지 떠서 가방 하나가 된다 (약 4초, 한 번).
 * 화면을 내려 이 칸이 보일 때 시작한다. 다 뜬 뒤에는 실타래 · 코바늘만 아주 천천히 흔들린다.
 * 그림을 누르면 살짝 사라졌다가 처음부터 다시 뜬다.
 * 밤에는 다른 그림: 스탠드 불이 깜빡 켜지고, 불빛 아래 목도리가 한 단씩 자란다 (찻잔 김 · 잠든 고양이).
 */
export function StoryArt() {
  const ref = useRef<HTMLDivElement>(null);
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
    <div key={run} ref={ref} className={`${styles.artWrap} ${go ? styles.artGo : ''} ${out ? styles.artOut : ''}`} onClick={replay} aria-hidden>
    <svg className={`${styles.art} ${styles.dayOnly}`} viewBox="0 0 540 400">
      <ellipse cx="270" cy="352" rx="240" ry="16" className={styles.artShadow} />
      <path className={styles.artThread} d="M168 262 C 220 340, 262 330, 300 302" />
      <rect className={styles.artBag} x="296" y="164" width="186" height="152" rx="22" />
      {XS.map((x, i) => (
        <ellipse key={x} className={styles.artChain} style={delay(1.5 + i * 0.06)} cx={x} cy="300" rx="10" ry="6" />
      ))}
      {ROWS.map((y, r) =>
        XS.map((x, i) => (
          <g key={`${y}-${x}`} className={styles.artSc} style={delay(2 + r * 0.28 + i * 0.025)}>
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
    </svg>
    <svg className={`${styles.art} ${styles.nightOnly}`} viewBox="0 -40 520 300">
      <defs>
        <linearGradient id="shopLampLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3c98b" stopOpacity="0.5" />
          <stop offset="1" stopColor="#f3c98b" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <polygon className={styles.nCone} fill="url(#shopLampLight)" points="366,84 404,98 440,236 210,236" />
      <line className={styles.nTable} x1="20" y1="236" x2="500" y2="236" />
      <path className={styles.nLamp} d="M458 232 L458 112 L404 66" />
      <path className={styles.nShade} d="M392 44 L428 68 L408 100 L356 80 Z" />
      <circle className={styles.nBulb} cx="384" cy="90" r="8" />
      <rect x="432" y="230" width="52" height="7" rx="3.5" fill="var(--wood)" />
      <path className={styles.nMug} d="M40 200 h40 v26 a8 8 0 0 1-8 8 h-24 a8 8 0 0 1-8-8z" />
      <path className={styles.nMug} fill="none" d="M80 206 a8 8 0 0 1 0 16" />
      <g className={styles.nSteam}>
        <path d="M52 192 c-6 -8 6 -12 0 -22" />
        <path d="M66 192 c-6 -8 6 -12 0 -22" style={{ animationDelay: '1.2s' }} />
      </g>
      <g transform="translate(100 192)">
        <path className={`${styles.nCat} ${styles.nTail}`} d="M6 38 C -10 40, -12 24, 0 22" />
        <path className={styles.nCat} d="M4 42 C 0 12, 80 8, 86 36 C 88 44, 8 48, 4 42 Z" />
        <path className={styles.nCat} d="M62 16 l3 -11 l8 9 l7 -9 l1 13" />
      </g>
      <text className={styles.nZ} x="186" y="188">z</text>
      <text className={styles.nZ} x="198" y="174" style={{ animationDelay: '2s' }}>z</text>
      <g transform="translate(206 196) scale(0.38)">
        <circle cx="50" cy="50" r="44" className={styles.yBody} />
        <g className={styles.yLine}>
          <path d="M14 38 C 34 22, 66 22, 86 40" />
          <path d="M10 52 C 34 34, 70 34, 92 54" />
          <path d="M14 66 C 38 48, 70 50, 88 70" />
          <path d="M30 14 C 22 40, 26 70, 42 92" />
          <path d="M46 8 C 38 36, 42 68, 58 94" />
        </g>
      </g>
      <path className={styles.nWool} d="M240 222 C 250 236, 262 232, 272 222" />
      {SCARF.map((r) => (
        <rect key={r} className={styles.nRow} style={delay(1.4 + r * 0.35)} x={272 + r * 12} y="206" width="11" height="26" rx="3" fill={r % 2 ? 'var(--yarn)' : 'var(--brand)'} />
      ))}
      <path className={styles.nFringe} style={delay(4.6)} d="M382 210 h10 M382 216 h10 M382 222 h10 M382 228 h10" />
      <g className={styles.artHook}>
        <path d="M378 204 L 414 150" className={styles.artHookBody} />
      </g>
    </svg>
    </div>
  );
}
