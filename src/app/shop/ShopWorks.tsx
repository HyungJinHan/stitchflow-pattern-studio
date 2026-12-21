'use client';

import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { shopPhotoUrl, type ShowcaseItem } from '@/lib/showcase';
import { ShopPhoto } from './ShopPhoto';
import styles from './shop.module.css';

const TONES = ['t1', 't3', 't2', 't4', 't5', 't6'];

/** 작품 모음 — 사진을 누르면 크게 본다 (Esc · 바깥 누르기로 닫기) */
export function ShopWorks({ works }: { works: ShowcaseItem[] }) {
  const [open, setOpen] = useState<ShowcaseItem | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <div className={styles.grid}>
        {works.map((w, i) => (
          <button key={w.id} id={`work-${w.id}`} type="button" className={styles.card} onClick={() => setOpen(w)}>
            <div className={`${styles.ph} ${styles[TONES[i % TONES.length]]}`}>
              <ShopPhoto className={styles.photo} src={shopPhotoUrl(w)} alt={w.title} lazy />
            </div>
            <b>{w.title}</b>
            {w.intro && <span>{w.intro}</span>}
          </button>
        ))}
      </div>
      {open && (
        <div className={styles.viewer} role="dialog" aria-modal="true" aria-label={open.title} onClick={() => setOpen(null)}>
          {/* 목록에서 받아 둔 작은 사진을 먼저 보이고, 큰 사진을 다 받으면 그 위에 바꿔 끼운다 */}
          <figure className={styles.viewerPhoto} onClick={(e) => e.stopPropagation()}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shopPhotoUrl(open)} alt="" aria-hidden />
              <ShopPhoto key={open.id} className={styles.viewerFull} src={shopPhotoUrl(open, 'full')} alt={open.title} />
              {/* 작품 이름 — 사진 아래쪽 위에 공방 색 카드로 */}
              <figcaption className={styles.viewerCap}>
                <b>{open.title}</b>
                {open.intro && <span>{open.intro}</span>}
              </figcaption>
          </figure>
          <button type="button" className={styles.viewerClose} aria-label="닫기" onClick={() => setOpen(null)}>
            <X className="size-5" />
          </button>
        </div>
      )}
    </>
  );
}
