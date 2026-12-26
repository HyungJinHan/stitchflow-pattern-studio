/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import { ImageUp, X } from 'lucide-react';
import { IconHasBackground, prepareIcon } from '@/lib/client/image';
import { useBackLayer } from '@/lib/client/useBackLayer';
import { ICON_GROUPS, isOwnIcon } from '@/lib/shopIcons';
import { ShopIcon } from '../ShopIcon';
import styles from './admin.module.css';

/** 「만드는 것」 칸의 아이콘 고르기 — 목록에서 고르거나 내 그림을 올린다 */
export function IconDialog({ title, value, own, onPick, onClose }: { title: string; value: string; /** 다른 칸에 이미 올려 쓰는 그림 */ own: string[]; onPick: (icon: string) => void; onClose: () => void }) {
  useBackLayer(onClose);
  const file = useRef<HTMLInputElement>(null);
  /** 올린 그림 확인 — src 는 올린 그대로, icon 은 저장할 모양 */
  const [up, setUp] = useState<{ src: string; icon: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => () => void (up && URL.revokeObjectURL(up.src)), [up]);

  const read = async (f: File) => {
    setError(null);
    try {
      const icon = await prepareIcon(f);
      if (!isOwnIcon(icon)) setError('그림이 너무 복잡해요. 더 단순한 그림을 올려 주세요.');
      else setUp({ src: URL.createObjectURL(f), icon });
    } catch (e) {
      setError(e instanceof IconHasBackground ? '배경이 있는 그림이라 아이콘으로 쓸 수 없어요. 배경을 지운 그림을 올려 주세요.' : '그림을 열 수 없어요. PNG 나 SVG 그림을 올려 주세요.');
    }
  };

  const groups = [...(own.length ? [{ name: '올린 그림', icons: own.map((id, i) => ({ id, name: `그림 ${i + 1}` })) }] : []), ...ICON_GROUPS];
  const head = up ? '이 그림으로 넣을까요?' : `「${title}」 아이콘 고르기`;
  return (
    <div className={styles.dim} onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className={`${styles.dialog} ${styles.iconDialog}`} role="dialog" aria-modal="true" aria-label={head}>
        <div className={styles.dHead}>
          <b>{head}</b>
          <button type="button" className={styles.icon} aria-label="닫기" autoFocus onClick={onClose}>
            <X aria-hidden />
          </button>
        </div>
        {up ? (
          <>
            <p className={styles.dLead}>다른 아이콘과 어울리도록 공방 색 한 가지로 바꿔서 보여요.</p>
            <div className={styles.iconPrev}>
              <figure>
                <div>
                  <img src={up.src} alt="올린 그림" />
                </div>
                <figcaption>올린 그림</figcaption>
              </figure>
              <figure>
                <div className={styles.prevDay}>
                  <ShopIcon icon={up.icon} />
                  <b>{title}</b>
                </div>
                <figcaption>낮 화면</figcaption>
              </figure>
              <figure>
                <div className={styles.prevNight}>
                  <ShopIcon icon={up.icon} />
                  <b>{title}</b>
                </div>
                <figcaption>밤 화면</figcaption>
              </figure>
            </div>
            <div className={styles.dFoot}>
              <button type="button" className={styles.ghost} onClick={() => setUp(null)}>
                다른 그림 고르기
              </button>
              <button type="button" className={styles.primary} onClick={() => onPick(up.icon)}>
                이 그림 쓰기
              </button>
            </div>
          </>
        ) : (
          <>
            <p className={styles.dLead}>누르면 바로 바뀌어요. 저장해야 공방 사이트에 나와요.</p>
            <div className={styles.iconScroll}>
              {groups.map((g) => (
                <section key={g.name}>
                  <h3>{g.name}</h3>
                  <div className={styles.iconGrid}>
                    {g.icons.map((i) => (
                      <button key={i.id} type="button" aria-pressed={i.id === value} onClick={() => onPick(i.id)}>
                        <ShopIcon icon={i.id} />
                        <span>{i.name}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <div className={styles.iconUp}>
              <div>
                <b>찾는 아이콘이 없나요?</b>
                <small>배경이 투명한 PNG나 SVG 그림을 올리면 돼요.</small>
              </div>
              <button type="button" className={styles.ghost} onClick={() => file.current?.click()}>
                <ImageUp aria-hidden /> 내 그림 올리기
              </button>
              <input
                ref={file}
                type="file"
                accept="image/png,image/svg+xml,image/webp"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void read(f);
                }}
              />
              {error && <p role="alert">{error}</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
