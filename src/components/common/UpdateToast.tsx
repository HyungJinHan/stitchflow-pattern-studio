'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { PartyPopper, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LATEST_RELEASE } from '@/lib/releases';
import styles from './UpdateToast.module.css';

/** 토스트가 저절로 사라지기까지 (마우스를 올리고 있으면 기다린다) */
const SHOW_MS = 6000;
const COLORS = ['#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#a855f7', '#ec4899', '#60a5fa'];

/** 폭죽 조각 — 토스트 뒤 가장자리에서 바깥 · 위로 튀었다가 떨어진다 (늘 같은 모양이 되게 고정 난수) */
const PIECES = (() => {
  let seed = 11;
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: 28 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const x0 = side * (60 + r() * 140); // 토스트 가운데에서 떨어진 출발점
    const dx = side * (50 + r() * 110); // 바깥으로
    const dy = -(24 + r() * 46); // 위로 튀었다가
    const round = r() < 0.3;
    return {
      key: i,
      round,
      style: {
        '--x0': `${x0}px`,
        '--dx': `${dx}px`,
        '--dy': `${dy}px`,
        '--fall': `${50 + r() * 60}px`,
        '--rot': `${Math.round((r() - 0.5) * 720)}deg`,
        width: round ? 6 : 5 + r() * 3,
        height: round ? 6 : 9 + r() * 5,
        background: COLORS[i % COLORS.length],
        animationDelay: `${Math.round(r() * 120)}ms`,
      } as CSSProperties,
    };
  });
})();

interface Props {
  open: boolean;
  onMore: () => void;
  onClose: () => void;
}

/**
 * 수정 버전 업데이트를 알리는 위 가운데 토스트 (12-18 형진님): 폭죽이 한 번 터지고, 6초 뒤 저절로 사라진다.
 * «자세히» 는 «새 소식» 창을 연다. 동작 줄이기를 켠 분에게는 폭죽 없이 (CSS 가 고른다).
 */
export function UpdateToast({ open, onMore, onClose }: Props) {
  const t = useTranslations('news');
  const [hover, setHover] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open || hover) return;
    const id = setTimeout(() => closeRef.current(), SHOW_MS);
    return () => clearTimeout(id);
  }, [open, hover]);

  if (!open) return null;
  return (
    <div className={styles.wrap} role="status" aria-live="polite" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className={styles.confetti} aria-hidden>
        {PIECES.map((p) => (
          <i key={p.key} className={p.round ? styles.round : undefined} style={p.style} />
        ))}
      </div>
      <div className={styles.card}>
        <span className={styles.icon}>
          <PartyPopper className="size-[18px]" />
        </span>
        <span className={styles.text}>
          <b>{t('toastTitle', { version: LATEST_RELEASE.version })}</b>
          <span>{LATEST_RELEASE.title}</span>
        </span>
        <Button variant="outline" onClick={onMore} className="text-primary">
          {t('toastMore')}
        </Button>
        <Button variant="ghost" size="icon-xs" onClick={onClose} aria-label={t('toastClose')} className="text-muted-foreground">
          <X />
        </Button>
      </div>
    </div>
  );
}
