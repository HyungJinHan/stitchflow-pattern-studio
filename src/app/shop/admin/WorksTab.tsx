'use client';
/* eslint-disable @next/next/no-img-element */
import { ArrowDown, ArrowUp, ExternalLink } from 'lucide-react';
import { SHOWCASE_INTRO_MAX, workYear, type ShopWork } from '@/lib/showcase';
import styles from './admin.module.css';

/** 관리 화면의 작품 사진 — 관리자만 열리는 주소라 숨긴 작품도 보인다 */
export const adminWorkPhoto = (w: Pick<ShopWork, 'id' | 'version'>, size: 'full' | 'thumb' = 'thumb') =>
  `/api/shop/admin/works/${w.id}/photo?v=${encodeURIComponent(w.version)}${size === 'thumb' ? '&size=thumb' : ''}`;

/** 공개 작품 — 보이기 · 짧은 소개 · 순서 */
export function WorksTab({ works, onWork, onOrder }: { works: ShopWork[]; onWork: (id: string, patch: Partial<Pick<ShopWork, 'on' | 'intro'>>) => void; onOrder: (ids: string[]) => void }) {
  const move = (i: number, d: number) => {
    const ids = works.map((w) => w.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    onOrder(ids);
  };
  return (
    <>
      <div className={styles.lead}>
        <h1>공개 작품</h1>
        <p>완성 사진이 있는 작품이 나와요. 켠 작품이 이 순서대로 「최근에 뜬 작품」에 보여요. 도안은 나가지 않아요.</p>
      </div>
      {works.length === 0 && <p className={styles.none}>완성 사진이 있는 작품이 아직 없어요. 뜨개노트에서 작품에 완성 사진을 올려 주세요.</p>}
      <ul className={styles.works}>
        {works.map((w, i) => (
          <li key={w.id} className={w.on ? '' : styles.off}>
            <div className={styles.wthumb}>
              <img src={adminWorkPhoto(w)} alt="" loading="lazy" />
            </div>
            <div className={styles.wbody}>
              <b>{w.title}</b>
              <small>
                {workYear(w)} ·{' '}
                <a href={`/projects/${w.id}`} target="_blank" rel="noreferrer">
                  뜨개노트에서 열기 <ExternalLink aria-hidden />
                </a>
              </small>
              <label className={styles.intro}>
                <input value={w.intro} placeholder="짧은 소개 (선택)" aria-label={`${w.title} 짧은 소개`} maxLength={SHOWCASE_INTRO_MAX} onChange={(e) => onWork(w.id, { intro: e.target.value })} />
                <span>
                  {w.intro.length}/{SHOWCASE_INTRO_MAX}
                </span>
              </label>
            </div>
            <div className={styles.wside}>
              <button type="button" className={`${styles.switch} ${w.on ? styles.switchOn : ''}`} role="switch" aria-checked={w.on} aria-label={`${w.title} 공방 사이트에 보이기`} onClick={() => onWork(w.id, { on: !w.on })}>
                <i />
              </button>
              <small>{w.on ? '보이는 중' : '숨김'}</small>
              <div className={styles.row}>
                <button type="button" aria-label={`${w.title} 위로`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp aria-hidden />
                </button>
                <button type="button" aria-label={`${w.title} 아래로`} disabled={i === works.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown aria-hidden />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
