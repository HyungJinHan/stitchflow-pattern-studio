'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useBackLayer } from '@/lib/client/useBackLayer';
import { focusStyle, type Focus } from '@/lib/shopSite';
import { ShopImg } from './ShopImg';
import styles from './shop.module.css';

/** 화면에 그릴 공방 사진 한 장 */
export interface GalleryView {
  src: string;
  alt: string;
  caption?: string;
  focus: Focus;
}

/** 공방 사진 칸 + 크게 보기 (← → · Esc · 휴대폰은 옆으로 밀기) */
export function GalleryGrid({ photos }: { photos: GalleryView[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const n = photos.length;
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + n) % n)), [n]);
  const startX = useRef<number | null>(null);

  useBackLayer(() => setOpen(null), open !== null);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, go]);

  const cur = open === null ? null : photos[open];
  return (
    <>
      <div className={styles.galleryMosaic} data-count={photos.length}>
        {photos.map((p, i) => (
          <figure key={p.src} className={styles.galleryItem}>
            <button type="button" className={styles.galleryBtn} onClick={() => setOpen(i)} aria-label={`${p.caption || p.alt} 크게 보기`}>
              <ShopImg src={p.src} alt={p.alt} loading="lazy" style={focusStyle(p.focus)} />
            </button>
            
          </figure>
        ))}
      </div>
      {cur && (
        <div
          className={styles.lightbox}
          role="dialog"
          aria-modal="true"
          aria-label="사진 크게 보기"
          onClick={(e) => e.target === e.currentTarget && setOpen(null)}
          onPointerDown={(e) => (startX.current = e.clientX)}
          onPointerUp={(e) => {
            if (startX.current === null) return;
            const dx = e.clientX - startX.current;
            startX.current = null;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          }}
        >
          <button type="button" className={styles.lbClose} onClick={() => setOpen(null)} aria-label="닫기">
            <X aria-hidden />
          </button>
          <button type="button" className={`${styles.lbNav} ${styles.lbPrev}`} onClick={() => go(-1)} aria-label="이전 사진">
            <ChevronLeft aria-hidden />
          </button>
          <figure className={styles.lbFig}>
            <ShopImg tone="dark" brokenClass={styles.lbBroken} src={cur.src} alt={cur.alt} draggable={false} />
            <figcaption>
              {cur.caption && <span>{cur.caption}</span>}
              <small>
                {open! + 1} / {n}
              </small>
            </figcaption>
          </figure>
          <button type="button" className={`${styles.lbNav} ${styles.lbNext}`} onClick={() => go(1)} aria-label="다음 사진">
            <ChevronRight aria-hidden />
          </button>
        </div>
      )}
    </>
  );
}
