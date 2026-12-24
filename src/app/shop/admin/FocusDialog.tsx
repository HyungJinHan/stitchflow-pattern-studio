'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import { AlignCenterHorizontal, AlignCenterVertical, X, ZoomIn, ZoomOut } from 'lucide-react';
import styles from './admin.module.css';

const RATIO = 4 / 3; // 공방 풍경 칸 모양
const SNAP = 2; // 가운데에서 2% 안이면 가운데로 붙는다

type Focus = { x: number; y: number; z: number };

/**
 * 보일 부분 정하기 — 사진 위의 4:3 틀을 끌어 칸에 보일 곳을 고른다.
 * 가로 · 세로 가운데 가이드 선: 틀 가운데가 사진 가운데 선에 닿으면 그 선이 진해지고 붙는다.
 */
export function FocusDialog({ src, initial = { x: 50, y: 50, z: 1 }, onClose }: { src: string; initial?: Focus; onClose?: () => void }) {
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [f, setF] = useState<Focus>(initial);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ sx: number; sy: number; from: Focus } | null>(null);

  useEffect(() => {
    const im = new Image();
    im.onload = () => setNat({ w: im.naturalWidth, h: im.naturalHeight });
    im.src = src;
  }, [src]);

  if (!nat) return null;
  const tall = nat.w / nat.h < RATIO;
  const fw = (tall ? 100 : ((nat.h * RATIO) / nat.w) * 100) / f.z;
  const fh = (tall ? (nat.w / RATIO / nat.h) * 100 : 100) / f.z;
  const fit = (v: number, span: number) => {
    const c = Math.min(100 - span / 2, Math.max(span / 2, v));
    return Math.abs(c - 50) < SNAP ? 50 : c;
  };
  const put = (n: Partial<Focus>) =>
    setF((o) => {
      const z = n.z ?? o.z;
      const w = (tall ? 100 : ((nat.h * RATIO) / nat.w) * 100) / z;
      const h = (tall ? (nat.w / RATIO / nat.h) * 100 : 100) / z;
      return { z, x: fit(n.x ?? o.x, w), y: fit(n.y ?? o.y, h) };
    });
  const onX = Math.abs(f.x - 50) < 0.01;
  const onY = Math.abs(f.y - 50) < 0.01;
  const pos = (c: number, span: number) => (span >= 100 ? 50 : ((c - span / 2) / (100 - span)) * 100);

  return (
    <div className={styles.dim}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-label="보일 부분 정하기">
        <div className={styles.dHead}>
          <b>보일 부분 정하기</b>
          <button type="button" className={styles.icon} onClick={onClose} aria-label="닫기">
            <X aria-hidden />
          </button>
        </div>
        <p className={styles.dLead}>틀을 끌어 공방 풍경 칸에 보일 곳을 골라요. 틀 가운데가 사진 가운데 선에 닿으면 붙어요. 크게 보기에서는 사진 전체가 나와요.</p>
        <div className={styles.dBody}>
          <div
            ref={box}
            className={styles.stage}
            style={{ aspectRatio: `${nat.w} / ${nat.h}` }}
            onPointerDown={(e) => {
              (e.target as Element).setPointerCapture?.(e.pointerId);
              drag.current = { sx: e.clientX, sy: e.clientY, from: f };
            }}
            onPointerMove={(e) => {
              if (!drag.current || !box.current) return;
              const r = box.current.getBoundingClientRect();
              const d = drag.current;
              put({ x: d.from.x + ((e.clientX - d.sx) / r.width) * 100, y: d.from.y + ((e.clientY - d.sy) / r.height) * 100 });
            }}
            onPointerUp={() => (drag.current = null)}
          >
            <img src={src} alt="" draggable={false} />
            {/* 사진 가운데 가이드 선 (가로 · 세로) */}
            <i className={`${styles.guide} ${styles.gH} ${onY ? styles.gOn : ''}`} style={{ top: '50%' }} />
            <i className={`${styles.guide} ${styles.gV} ${onX ? styles.gOn : ''}`} style={{ left: '50%' }} />
            <div className={styles.frame} style={{ left: `${f.x - fw / 2}%`, top: `${f.y - fh / 2}%`, width: `${fw}%`, height: `${fh}%` }}>
              <i className={styles.cross} />
            </div>
            {(onX || onY) && <span className={styles.snapTag}>{onX && onY ? '정가운데' : onX ? '세로 가운데' : '가로 가운데'}</span>}
          </div>
          <div className={styles.side}>
            <div className={styles.sideLabel}>칸에 이렇게 보여요</div>
            <div
              className={styles.preview}
              style={{ backgroundImage: `url(${src})`, backgroundSize: `${10000 / fw}% ${10000 / fh}%`, backgroundPosition: `${pos(f.x, fw)}% ${pos(f.y, fh)}%` }}
            />
            <div className={styles.sideLabel}>확대</div>
            <div className={styles.zoom}>
              <ZoomOut aria-hidden />
              <input type="range" min={1} max={2.5} step={0.05} value={f.z} onChange={(e) => put({ z: Number(e.target.value) })} aria-label="확대" />
              <ZoomIn aria-hidden />
            </div>
            <div className={styles.sideLabel}>가운데 맞추기</div>
            <div className={styles.snaps}>
              <button type="button" className={onX ? styles.snapOn : ''} onClick={() => put({ x: 50 })}>
                <AlignCenterVertical aria-hidden /> 좌우 가운데
              </button>
              <button type="button" className={onY ? styles.snapOn : ''} onClick={() => put({ y: 50 })}>
                <AlignCenterHorizontal aria-hidden /> 위아래 가운데
              </button>
            </div>
          </div>
        </div>
        <div className={styles.dFoot}>
          <button type="button" className={styles.ghost} onClick={onClose}>
            취소
          </button>
          <button type="button" className={styles.primary} onClick={onClose}>
            이대로 쓰기
          </button>
        </div>
      </div>
    </div>
  );
}
