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
  /** 크게 보기 사진 비율 (가로 / 세로) — 사진 상자를 사진 크기에 꼭 맞춘다 (모르면 4:5) */
  const [ratio, setRatio] = useState(0.8);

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
          <figure
            className={styles.viewerPhoto}
            style={{ '--r': ratio } as React.CSSProperties}
            onClick={(e) => e.stopPropagation()}
          >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={shopPhotoUrl(open)}
                alt=""
                aria-hidden
                ref={(el) => {
                  if (el?.complete && el.naturalWidth) setRatio(el.naturalWidth / el.naturalHeight);
                }}
                onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
              />
              <ShopPhoto key={open.id} className={styles.viewerFull} src={shopPhotoUrl(open, 'full')} alt={open.title} />
              {/* 작품 이름 — 사진 오른쪽 위에 작은 꼬리표로 (사진을 가리지 않게 이름만, 소개는 마우스를 올리면) */}
              <figcaption className={styles.viewerCap} title={open.intro || undefined}>
                {open.title}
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
