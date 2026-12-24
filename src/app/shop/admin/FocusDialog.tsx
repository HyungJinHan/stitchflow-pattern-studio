'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import { AlignCenterHorizontal, AlignCenterVertical, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useBackLayer } from '@/lib/client/useBackLayer';
import { focusAt, focusStyle, frameOf, type Focus } from '@/lib/shopSite';
import styles from './admin.module.css';

/**
 * 보일 부분 정하기 — 사진 위의 틀(PC 의 실제 칸 모양)을 끌어 칸에 보일 곳을 고른다.
 * 가로 · 세로 가운데 가이드 선: 틀 가운데가 사진 가운데 선에 닿으면 그 선이 진해지고 붙는다.
 */
export function FocusDialog({
  src,
  value,
  ratio,
  onDone,
  onClose,
}: {
  src: string;
  value: Focus;
  ratio: { pc: number; phone: number };
  onDone: (f: Focus) => void;
  onClose: () => void;
}) {
  const [photo, setPhoto] = useState<number | null>(null);
  const [f, setF] = useState<Focus>(value);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ sx: number; sy: number; cx: number; cy: number } | null>(null);

  useBackLayer(onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const r = photo ?? 1;
  const fr = frameOf(f, r, ratio.pc);
  const put = (cx: number, cy: number, z = f.z) => setF(focusAt(cx, cy, z, r, ratio.pc));
  const onX = Math.abs(fr.cx - 50) < 0.05;
  const onY = Math.abs(fr.cy - 50) < 0.05;

  return (
    <div className={styles.dim} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-label="보일 부분 정하기">
        <div className={styles.dHead}>
          <b>보일 부분 정하기</b>
          <button type="button" className={styles.icon} onClick={onClose} aria-label="닫기">
            <X aria-hidden />
          </button>
        </div>
        <p className={styles.dLead}>틀을 끌어 칸에 보일 곳을 골라요. 틀 가운데가 사진 가운데 선에 닿으면 붙어요.</p>
        <div className={styles.dBody}>
          <div
            ref={box}
            className={styles.stage}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { sx: e.clientX, sy: e.clientY, cx: fr.cx, cy: fr.cy };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || !box.current) return;
              const b = box.current.getBoundingClientRect();
              put(d.cx + ((e.clientX - d.sx) / b.width) * 100, d.cy + ((e.clientY - d.sy) / b.height) * 100);
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            <img
              src={src}
              alt=""
              draggable={false}
              ref={(el) => {
                if (el?.complete && el.naturalWidth && photo === null) setPhoto(el.naturalWidth / el.naturalHeight);
              }}
              onLoad={(e) => setPhoto(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
            />
            {photo !== null && (
              <>
                <div className={styles.frame} style={{ left: `${fr.cx - fr.w / 2}%`, top: `${fr.cy - fr.h / 2}%`, width: `${fr.w}%`, height: `${fr.h}%` }}>
                  <i className={styles.cross} />
                </div>
                <i className={`${styles.guide} ${styles.gH} ${onY ? styles.gOn : ''}`} />
                <i className={`${styles.guide} ${styles.gV} ${onX ? styles.gOn : ''}`} />
                {(onX || onY) && <span className={styles.snapTag}>{onX && onY ? '정가운데' : onX ? '좌우 가운데' : '위아래 가운데'}</span>}
              </>
            )}
          </div>
          <div className={styles.side}>
            <div className={styles.sideLabel}>칸에 이렇게 보여요</div>
            <div className={styles.previews}>
              {(['pc', 'phone'] as const).map((k) => (
                <figure key={k}>
                  <div style={{ aspectRatio: ratio[k] }}>
                    <img src={src} alt="" style={focusStyle(f)} />
                  </div>
                  <figcaption>{k === 'pc' ? 'PC' : '휴대폰'}</figcaption>
                </figure>
              ))}
            </div>
            <div className={styles.sideLabel}>확대</div>
            <div className={styles.zoom}>
              <ZoomOut aria-hidden />
              <input type="range" min={1} max={2.5} step={0.05} value={f.z} onChange={(e) => put(fr.cx, fr.cy, Number(e.target.value))} aria-label="확대" />
              <ZoomIn aria-hidden />
            </div>
            <div className={styles.sideLabel}>가운데 맞추기</div>
            <div className={styles.snaps}>
              <button type="button" className={onX ? styles.snapOn : ''} onClick={() => put(50, fr.cy)}>
                <AlignCenterVertical aria-hidden /> 좌우 가운데
              </button>
              <button type="button" className={onY ? styles.snapOn : ''} onClick={() => put(fr.cx, 50)}>
                <AlignCenterHorizontal aria-hidden /> 위아래 가운데
              </button>
            </div>
          </div>
        </div>
        <div className={styles.dFoot}>
          <button type="button" className={styles.ghost} onClick={onClose}>
            취소
          </button>
          <button type="button" className={styles.primary} onClick={() => onDone(f)}>
            이대로 쓰기
          </button>
        </div>
      </div>
    </div>
  );
}
