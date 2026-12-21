'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import styles from './Landing.module.css';
import { SHOT } from './shot';
import { IconText } from '@/components/common/LineIcon';

/** 구역별 밝게 비출 자리 (그림 대비 %: 왼쪽 · 위 · 너비 · 높이) · eg = 예시 상자가 있는가 (특징 세 줄과 겹치면 뺀다) */
const STEPS = [
  { key: 'parts', box: [0, 18.2, 26.3, 20.1], eg: true },
  { key: 'text', box: [0, 38.3, 26.3, 61.7], eg: true },
  { key: 'palette', box: [26.4, 10.8, 8.9, 85.7], eg: false },
  { key: 'chart', box: [44.5, 15.5, 46.4, 76.2], eg: true },
  { key: 'download', box: [69.3, 0.6, 20.8, 24.6], eg: false },
] as const;
type Box = readonly number[];

const pct = (n: number) => `${n}%`;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const boxStyle = (b: Box) => ({ left: pct(b[0]), top: pct(b[1]), width: pct(b[2]), height: pct(b[3]) });

/**
 * 떠오르는 카드: 비춘 구역만 1.15~1.8배로 키워 바탕 위에 띄운다 (바탕은 제자리 · 어둡게, 12-18 목업 9 B안).
 * 카드 안에 그림 전체를 깔고 구역만 보이게 옮긴다 — 모두 % 라 화면 크기와 상관없다.
 */
function popStyle(b: Box) {
  const [x, y, w, h] = b;
  const scale = clamp(Math.min(80 / w, 80 / h), 1.15, 1.8);
  const pw = w * scale;
  const ph = h * scale;
  return {
    card: { left: pct(clamp(x + w / 2 - pw / 2, 1, 99 - pw)), top: pct(clamp(y + h / 2 - ph / 2, 1.5, 98.5 - ph)), width: pct(pw), height: pct(ph) },
    shot: { left: pct((-x / w) * 100), top: pct((-y / h) * 100), width: pct(10000 / w), height: pct(10000 / h) },
  };
}

/**
 * 작업 화면 둘러보기: 그림이 화면에 붙은 채로, 스크롤 한 칸마다 다음 구역을 비추고 설명을 바꾼다.
 * 바탕은 제자리에서 어둡게, 비춘 구역만 카드로 떠올라 커지고 · 설명(특징 세 줄)은 아래에서 올라온다.
 * 움직임 줄이기를 켠 분에게는 다섯 장면을 차례로 늘어놓는다 (CSS 가 고른다).
 */
export function FeatureTour() {
  const t = useTranslations('landing');
  const [active, setActive] = useState(0);
  const marks = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    // 화면 가운데를 지난 마지막 표시가 지금 단계 (한 번에 멀리 건너뛰어도 맞게 스크롤 위치로 센다)
    let frame = 0;
    const update = () => {
      frame = 0;
      const mid = window.innerHeight / 2;
      let step = 0;
      marks.current.forEach((m, i) => {
        if (m && m.getBoundingClientRect().top < mid) step = i;
      });
      setActive(step);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const total = STEPS.length;
  const caption = (s: (typeof STEPS)[number], i: number) => (
    <>
      <div className={styles.stepNo}>{t('stepOf', { n: i + 1, total })}</div>
      <h3>{t(`steps.${s.key}.title`)}</h3>
      <p>{t(`steps.${s.key}.body`)}</p>
      <ul className={styles.points}>
        <li><IconText text={t(`steps.${s.key}.p1`)} /></li>
        <li>{t(`steps.${s.key}.p2`)}</li>
        <li>{t(`steps.${s.key}.p3`)}</li>
      </ul>
      {s.eg && <div className={styles.eg}>{t(`steps.${s.key as 'parts' | 'text' | 'chart'}.eg`)}</div>}
    </>
  );
  const step = STEPS[active];
  const pop = popStyle(step.box);
  const last = active === total - 1;

  return (
    <>
      <div className={styles.tour}>
        <div className={styles.tourSticky}>
          <div className={styles.stage}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SHOT.src} alt={t('shotAlt')} width={SHOT.w} height={SHOT.h} />
            <div className={styles.spot} style={boxStyle(step.box)} aria-hidden />
            <div className={styles.pop} style={pop.card} aria-hidden>
              <div className={styles.popShot} style={pop.shot}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={SHOT.src} alt="" width={SHOT.w} height={SHOT.h} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.menu} data-on={step.key === 'download'} src="/landing/menu.webp" alt="" />
              </div>
            </div>
          </div>
          <div className={styles.side}>
            <div className={styles.caps} aria-live="polite">
              {STEPS.map((s, i) => (
                <div key={s.key} className={styles.cap} data-on={i === active} aria-hidden={i !== active}>
                  {caption(s, i)}
                </div>
              ))}
            </div>
            <div className={styles.dots} aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s.key} data-on={i === active} />
              ))}
            </div>
          </div>
          {/* 투어 전체 아래 가운데 — 마지막 단계에서는 숨긴다 */}
          <div className={styles.scrollHint} data-hide={last} aria-hidden>
            <span>{t('scrollHint')}</span>
            <span className={styles.arrows}>
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>
        <div className={styles.marks} aria-hidden>
          {STEPS.map((s, i) => (
            <div
              key={s.key}
              data-step={i}
              ref={(el) => {
                marks.current[i] = el;
              }}
            />
          ))}
        </div>
      </div>

      <ol className={styles.tourStatic}>
        {STEPS.map((s, i) => (
          <li key={s.key}>
            <div className={styles.thumb}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SHOT.src} alt="" width={SHOT.w} height={SHOT.h} loading="lazy" />
              {s.key === 'download' && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.menu} data-on src="/landing/menu.webp" alt="" loading="lazy" />
              )}
              <div className={`${styles.spot} ${styles.spotLine}`} style={boxStyle(s.box)} aria-hidden />
            </div>
            <div>{caption(s, i)}</div>
          </li>
        ))}
      </ol>
    </>
  );
}
