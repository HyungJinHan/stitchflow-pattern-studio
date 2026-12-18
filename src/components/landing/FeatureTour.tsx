'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import styles from './Landing.module.css';
import { SHOT } from './shot';

/** 구역별 밝게 비출 자리 (그림 대비 %: 왼쪽 · 위 · 너비 · 높이) */
const STEPS = [
  { key: 'parts', box: [0, 9.4, 26.3, 20.1] },
  { key: 'text', box: [0, 29.6, 26.3, 65.6] },
  { key: 'palette', box: [26.4, 14.4, 8.9, 82] },
  { key: 'chart', box: [47, 21.6, 41.2, 67.7] },
  { key: 'download', box: [71.6, 0.6, 21.6, 24.8] },
] as const;

const boxStyle = (b: readonly number[]) => ({ left: `${b[0]}%`, top: `${b[1]}%`, width: `${b[2]}%`, height: `${b[3]}%` });

/**
 * 작업 화면 둘러보기: 그림이 화면에 붙은 채로, 스크롤 한 칸마다 다음 구역을 비추고 설명을 바꾼다.
 * 비춘 곳만 밝고 나머지는 어둡게 · 테두리가 다음 구역으로 옮겨 가고 · 설명은 아래에서 올라온다.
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
  const caption = (key: (typeof STEPS)[number]['key'], i: number) => (
    <>
      <div className={styles.stepNo}>{t('stepOf', { n: i + 1, total })}</div>
      <h3>{t(`steps.${key}.title`)}</h3>
      <p>{t(`steps.${key}.body`)}</p>
      <div className={styles.eg}>{t(`steps.${key}.eg`)}</div>
    </>
  );

  return (
    <>
      <div className={styles.tour}>
        <div className={styles.tourSticky}>
          <div className={styles.stage}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SHOT.src} alt={t('shotAlt')} width={SHOT.w} height={SHOT.h} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.menu} data-on={STEPS[active].key === 'download'} src="/landing/menu.webp" alt="" />
            <div className={styles.spot} style={boxStyle(STEPS[active].box)} aria-hidden />
          </div>
          <div className={styles.side}>
            <div className={styles.caps} aria-live="polite">
              {STEPS.map((s, i) => (
                <div key={s.key} className={styles.cap} data-on={i === active} aria-hidden={i !== active}>
                  {caption(s.key, i)}
                </div>
              ))}
            </div>
            <div className={styles.dots} aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s.key} data-on={i === active} />
              ))}
            </div>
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
              <div className={styles.spot} style={boxStyle(s.box)} aria-hidden />
            </div>
            <div>{caption(s.key, i)}</div>
          </li>
        ))}
      </ol>
    </>
  );
}
