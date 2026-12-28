'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Crop, GripVertical, ImagePlus, Images, RotateCcw, X } from 'lucide-react';
import { useBackLayer } from '@/lib/client/useBackLayer';
import { pageOf } from '@/lib/paging';
import type { ShopWork } from '@/lib/showcase';
import { CAPTION_MAX, DEFAULT_FOCUS, focusStyle, GALLERY_MAX, galleryRatio, heroRatio, resolveHero, type Focus, type GalleryPhoto, type HeroPick, type ShopSite } from '@/lib/shopSite';
import { ShopImg } from '../ShopImg';
import { FocusDialog } from './FocusDialog';
import { AdminPager, SearchField } from './controls';
import { adminWorkPhoto, findWorks } from './WorksTab';
import styles from './admin.module.css';

/** 관리 화면의 올린 사진 — 아직 저장하지 않은 사진도 보인다 */
const adminPhoto = (id: string, size: 'full' | 'thumb' = 'thumb') => `/api/shop/admin/photos?id=${id}${size === 'thumb' ? '&size=thumb' : ''}`;
/** 사진 고르기 창 한 쪽의 작품 수 (PC 6칸 두 줄 · 휴대폰 3칸 네 줄) */
const PICK_PAGE = 12;
const SLOT_NAMES = ['왼쪽 큰 사진', '오른쪽 위', '오른쪽 아래'];

type Props = {
  site: ShopSite;
  /** 공개한 작품 (정한 순서대로) */
  works: ShopWork[];
  onHero: (hero: HeroPick[]) => void;
  onGallery: (gallery: GalleryPhoto[]) => void;
  /** 사진 파일들을 올리고 새 사진 이름을 돌려준다 */
  upload: (files: File[]) => Promise<string[]>;
  busy: boolean;
};

function FileButton({ className, multiple, disabled, onFiles, children }: { className: string; multiple?: boolean; disabled?: boolean; onFiles: (f: File[]) => void; children: React.ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => input.current?.click()}>
        {children}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={multiple}
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
    </>
  );
}

export function PhotosTab(props: Props) {
  return (
    <>
      <HeroPhotos {...props} />
      <GalleryPhotos {...props} />
    </>
  );
}

/** 맨 위 첫 화면의 사진 세 칸 — 칸 모양은 공방 사이트와 같다 */
function HeroPhotos({ site, works, onHero, upload, busy }: Props) {
  const [picking, setPicking] = useState<number | null>(null);
  const [cropping, setCropping] = useState<number | null>(null);
  const cells = resolveHero(site.hero, works);
  const set = (i: number, v: HeroPick) => onHero(site.hero.map((h, k) => (k === i ? v : h)));
  const srcOf = (i: number, size: 'full' | 'thumb' = 'full') => {
    const c = cells[i];
    return !c ? null : 'work' in c ? adminWorkPhoto(c.work, size) : adminPhoto(c.photo, size);
  };
  const crop = (i: number, focus: Focus) => {
    const c = cells[i];
    // 자동으로 나온 사진의 보일 부분을 정하면 그 사진을 고른 것으로 둔다
    if (c) set(i, 'work' in c ? { kind: 'work', id: c.work.id, focus } : { kind: 'photo', id: c.photo, focus });
  };
  return (
    <>
      <div className={styles.lead}>
        <h1>맨 위 사진</h1>
        <p>공방 사이트를 열면 가장 먼저 보이는 사진 세 장이에요. 고르지 않은 칸은 공개 작품 사진이 앞에서부터 자동으로 나와요.</p>
      </div>
      <div className={styles.hero}>
        {cells.map((c, i) => {
          const hidden = site.hero[i]?.kind === 'work' && (!c || !('work' in c) || c.work.id !== site.hero[i]?.id);
          const auto = !site.hero[i] || hidden;
          const src = srcOf(i);
          return (
            <div key={i} className={styles.heroCell}>
              {src && c ? <ShopImg tone="day" brokenClass={styles.heroBroken} src={src} alt="" style={focusStyle(c.focus)} /> : <span className={styles.heroNone}>보일 사진이 없어요</span>}
              <span className={`${styles.heroTag} ${auto ? '' : styles.heroPicked}`}>{auto ? '자동' : '직접 고름'}</span>
              <div className={styles.heroBar}>
                <button type="button" onClick={() => setPicking(i)} aria-label={`${SLOT_NAMES[i]} 사진 고르기`}>
                  <Images aria-hidden /> 고르기
                </button>
                {c && (
                  <button type="button" onClick={() => setCropping(i)} aria-label={`${SLOT_NAMES[i]} 보일 부분 정하기`}>
                    <Crop aria-hidden />
                  </button>
                )}
                {site.hero[i] && (
                  <button type="button" onClick={() => set(i, null)} aria-label={`${SLOT_NAMES[i]} 자동으로 되돌리기`}>
                    <RotateCcw aria-hidden />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {picking !== null && (
        <PickDialog
          title={`${SLOT_NAMES[picking]} 고르기`}
          current={site.hero[picking]}
          works={works}
          gallery={site.gallery}
          busy={busy}
          onPick={(v) => {
            set(picking, v);
            setPicking(null);
          }}
          onUpload={async (files) => {
            const [id] = await upload(files.slice(0, 1));
            if (id) {
              set(picking, { kind: 'photo', id, focus: DEFAULT_FOCUS });
              setPicking(null);
            }
          }}
          onClose={() => setPicking(null)}
        />
      )}
      {cropping !== null && cells[cropping] && (
        <FocusDialog
          src={srcOf(cropping)!}
          value={cells[cropping].focus}
          ratio={heroRatio(cropping)}
          onClose={() => setCropping(null)}
          onDone={(f) => {
            crop(cropping, f);
            setCropping(null);
          }}
        />
      )}
    </>
  );
}

function PickDialog({ title, current, works, gallery, busy, onPick, onUpload, onClose }: { title: string; current: HeroPick; works: ShopWork[]; gallery: GalleryPhoto[]; busy: boolean; onPick: (v: HeroPick) => void; onUpload: (f: File[]) => void; onClose: () => void }) {
  useBackLayer(onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const list = findWorks(works, query);
  const view = pageOf(list, page, PICK_PAGE);
  const on = (kind: 'work' | 'photo', id: string) => (current?.kind === kind && current.id === id ? styles.pickOn : '');
  return (
    <div className={styles.dim} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-label={title}>
        <div className={styles.dHead}>
          <b>{title}</b>
          <button type="button" className={styles.icon} onClick={onClose} aria-label="닫기">
            <X aria-hidden />
          </button>
        </div>
        <div className={styles.pickBody}>
          <div className={styles.pickTop}>
            <button type="button" className={`${styles.ghost} ${current ? '' : styles.pickOn}`} onClick={() => onPick(null)}>
              <RotateCcw aria-hidden /> 자동으로
            </button>
            <FileButton className={styles.ghost} disabled={busy} onFiles={onUpload}>
              <ImagePlus aria-hidden /> {busy ? '올리는 중…' : '새 사진 올리기'}
            </FileButton>
          </div>
          <div className={styles.sideLabel}>공개 작품 사진</div>
          {works.length === 0 && <p className={styles.none}>공개한 작품이 없어요.</p>}
          {works.length > PICK_PAGE && (
            <SearchField
              value={query}
              onChange={(v) => {
                setQuery(v);
                setPage(1);
              }}
            />
          )}
          {works.length > 0 && list.length === 0 && <p className={styles.none}>«{query.trim()}» 이름의 작품이 없어요.</p>}
          <div className={styles.picks}>
            {view.items.map((w) => (
              <button key={w.id} type="button" className={on('work', w.id)} onClick={() => onPick({ kind: 'work', id: w.id, focus: DEFAULT_FOCUS })}>
                <ShopImg tone="day" brokenClass={styles.broken43} src={adminWorkPhoto(w)} alt="" />
                <span>{w.title}</span>
              </button>
            ))}
          </div>
          <AdminPager page={view.page} pages={view.pages} onPage={setPage} note={`${query.trim() ? `「${query.trim()}」 ` : ''}${list.length}점 중 ${view.from}~${view.to}`} />
          {gallery.length > 0 && (
            <>
              <div className={styles.sideLabel}>공방 소개 사진</div>
              <div className={styles.picks}>
                {gallery.map((p, i) => (
                  <button key={p.id} type="button" className={on('photo', p.id)} onClick={() => onPick({ kind: 'photo', id: p.id, focus: DEFAULT_FOCUS })}>
                    <ShopImg tone="day" brokenClass={styles.broken43} src={adminPhoto(p.id)} alt="" />
                    <span>{p.caption || `${i + 1}번 사진`}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** 공방 소개 사진 (6장까지) — 손잡이를 끌거나 ‹ › 로 순서를 바꾼다 */
function GalleryPhotos({ site, onGallery, upload, busy }: Props) {
  const list = site.gallery;
  const [cropping, setCropping] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; to: number; x: number; y: number } | null>(null);

  const moved = (from: number, to: number) => {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
  };
  const from = drag ? list.findIndex((p) => p.id === drag.id) : -1;
  // 끄는 동안에는 카드를 옮겨 붙이지 않고 보이는 차례(CSS order)만 바꾼다 — 옮겨 붙이면 휴대폰에서 끌기가 끊긴다
  const shown = drag ? moved(from, drag.to) : list;
  const patch = (id: string, v: Partial<GalleryPhoto>) => onGallery(list.map((p) => (p.id === id ? { ...p, ...v } : p)));
  const crop = list.findIndex((p) => p.id === cropping);
  const left = GALLERY_MAX - list.length;

  const grab = (e: React.PointerEvent, id: string) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ id, to: list.findIndex((p) => p.id === id), x: e.clientX, y: e.clientY });
  };
  const over = (e: React.PointerEvent) => {
    if (!drag) return;
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-photo]')?.dataset.photo;
    const to = over && over !== drag.id ? shown.findIndex((p) => p.id === over) : drag.to;
    setDrag({ ...drag, to, x: e.clientX, y: e.clientY });
    if (e.clientY < 130) window.scrollBy(0, -12);
    else if (e.clientY > window.innerHeight - 100) window.scrollBy(0, 12);
  };
  const drop = () => {
    if (drag && drag.to !== from) onGallery(moved(from, drag.to));
    setDrag(null);
  };

  return (
    <>
      <div className={styles.lead}>
        <h1>공방 소개 사진</h1>
        <p>첫 화면 아래 「{site.texts.gallery.kicker}」에 이 순서대로 나와요. 사진 오른쪽 위 손잡이를 끌어서 순서를 바꿔요. {GALLERY_MAX}장까지 올릴 수 있고, 사진 속 촬영 위치 같은 정보는 지우고 올려요.</p>
      </div>
      <div className={styles.photoGrid}>
        {list.map((p) => {
          const i = shown.indexOf(p);
          const lifted = drag?.id === p.id;
          return (
            <div key={p.id} data-photo={p.id} className={`${styles.photoCard} ${lifted ? styles.lifting : ''}`} style={{ order: i }}>
              <div className={styles.thumb}>
                <ShopImg tone="day" brokenClass={styles.broken43} src={adminPhoto(p.id)} alt="" draggable={false} />
                <span className={styles.no}>{i + 1}</span>
                <button type="button" className={styles.grip} aria-label={`${i + 1}번 사진 끌어서 순서 바꾸기`} onPointerDown={(e) => grab(e, p.id)} onPointerMove={over} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
                  <GripVertical aria-hidden />
                </button>
              </div>
              <input className={styles.caption} value={p.caption} maxLength={CAPTION_MAX} placeholder="사진 설명 (선택)" aria-label={`${i + 1}번 사진 설명`} onChange={(e) => patch(p.id, { caption: e.target.value })} />
              <div className={styles.row}>
                <button type="button" aria-label="앞으로" disabled={i === 0} onClick={() => onGallery(moved(i, i - 1))}>
                  <ChevronLeft aria-hidden />
                </button>
                <button type="button" aria-label="뒤로" disabled={i === list.length - 1} onClick={() => onGallery(moved(i, i + 1))}>
                  <ChevronRight aria-hidden />
                </button>
                <button type="button" aria-label="보일 부분 정하기" onClick={() => setCropping(p.id)}>
                  <Crop aria-hidden />
                  <span className={styles.hideSm}>보일 부분</span>
                </button>
                <button type="button" className={styles.danger} aria-label="빼기" onClick={() => onGallery(list.filter((x) => x.id !== p.id))}>
                  <X aria-hidden />
                </button>
              </div>
              {lifted && <span className={styles.dropHere}>여기에 놓기</span>}
            </div>
          );
        })}
        {left > 0 && (
          <FileButton
            className={styles.add}
            multiple
            disabled={busy}
            onFiles={async (files) => {
              const ids = await upload(files.slice(0, left));
              if (ids.length) onGallery([...list, ...ids.map((id) => ({ id, caption: '', focus: DEFAULT_FOCUS }))]);
            }}
          >
            <ImagePlus aria-hidden />
            {busy ? '올리는 중…' : '사진 올리기'}
            <small>{left}장 더 올릴 수 있어요</small>
          </FileButton>
        )}
      </div>
      {drag && <ShopImg tone="day" brokenClass={styles.floating} brokenStyle={{ left: drag.x, top: drag.y }} className={styles.floating} src={adminPhoto(drag.id)} alt="" style={{ left: drag.x, top: drag.y }} />}
      {crop >= 0 && (
        <FocusDialog
          src={adminPhoto(list[crop].id, 'full')}
          value={list[crop].focus}
          ratio={galleryRatio(list.length, crop)}
          onClose={() => setCropping(null)}
          onDone={(focus) => {
            patch(list[crop].id, { focus });
            setCropping(null);
          }}
        />
      )}
    </>
  );
}
