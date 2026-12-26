'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, LogOut } from 'lucide-react';
import { preparePhoto } from '@/lib/client/image';
import { useBackLayer } from '@/lib/client/useBackLayer';
import type { ShopWork } from '@/lib/showcase';
import { shopSiteSchema, sortByOrder, usedPhotoIds, type ShopSite, type ShopTexts } from '@/lib/shopSite';
import { SHOP } from '@/lib/site';
import { PhotosTab } from './PhotosTab';
import { TextTab } from './TextTab';
import { WorksTab } from './WorksTab';
import styles from './admin.module.css';

type State = { site: ShopSite; works: ShopWork[] };

const TABS = [
  { key: 'photos', label: '사진' },
  { key: 'works', label: '공개 작품' },
  { key: 'text', label: '공방 글' },
] as const;
const GROUPS: Record<keyof ShopTexts, string> = { hero: '첫 화면', gallery: '공방 소개', make: '만드는 것', klass: '코바늘 클래스', story: '공방 이야기', visit: '오시는 길' };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const workChanged = (a: ShopWork, b?: ShopWork) => a.on !== b?.on || a.intro !== b?.intro || a.title !== b?.title;

/** 마지막으로 저장한 것과 다른 곳의 수 */
function countChanges(a: State, b: State): number {
  const old = new Map(b.works.map((w) => [w.id, w]));
  return (
    a.site.hero.filter((h, i) => !same(h, b.site.hero[i])).length +
    Number(!same(a.site.gallery, b.site.gallery)) +
    Number(!same(a.site.workOrder, b.site.workOrder)) +
    Number(!same(a.site.kinds, b.site.kinds)) +
    a.works.filter((w) => a.site.workKinds[w.id] !== b.site.workKinds[w.id]).length +
    (Object.keys(GROUPS) as (keyof ShopTexts)[]).filter((k) => !same(a.site.texts[k], b.site.texts[k])).length +
    a.works.filter((w) => workChanged(w, old.get(w.id))).length
  );
}

async function send<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? '잠시 뒤에 다시 해 주세요.');
  return body as T;
}

/** 공방 관리 — 고친 것은 「저장하고 사이트에 올리기」를 눌러야 공방 사이트에 나간다 */
export function AdminApp({ initial }: { initial: State }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('photos');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  /** 저장하지 않은 채 뒤로 가기를 눌렀다 */
  const [leaving, setLeaving] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  /** 이번에 올렸지만 아직 저장하지 않은 사진 */
  const fresh = useRef(new Set<string>());

  const changes = useMemo(() => countChanges(draft, saved), [draft, saved]);
  const works = useMemo(() => sortByOrder(draft.works, draft.site.workOrder), [draft.works, draft.site.workOrder]);
  const savedWorks = useMemo(() => new Map(saved.works.map((w) => [w.id, w])), [saved.works]);
  const savedTitles = useMemo(() => new Map(saved.works.map((w) => [w.id, w.title])), [saved.works]);
  const setSite = (patch: Partial<ShopSite>) => {
    setNote(null);
    setDraft((d) => ({ ...d, site: { ...d.site, ...patch } }));
  };

  useBackLayer(() => setLeaving(true), changes > 0 && !leaving, true);
  const goOut = useRef(false);
  useEffect(() => {
    if (!changes) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (!goOut.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changes]);

  /** 올렸지만 쓰지 않게 된 사진 파일 지우기 */
  const sweep = (keep: Set<string>) => {
    for (const id of fresh.current) if (!keep.has(id)) void fetch(`/api/shop/admin/photos?id=${id}`, { method: 'DELETE' }).catch(() => undefined);
    fresh.current.clear();
  };

  const upload = async (files: File[]): Promise<string[]> => {
    setUploading(true);
    setNote(null);
    const ids: string[] = [];
    try {
      for (const file of files) {
        const { photo, thumb } = await preparePhoto(file).catch(() => {
          throw new Error(`«${file.name}» 사진을 열 수 없어요. JPG 나 PNG 사진으로 올려 주세요.`);
        });
        const form = new FormData();
        form.set('file', new File([photo], 'photo.jpg', { type: 'image/jpeg' }));
        form.set('thumb', new File([thumb], 'thumb.jpg', { type: 'image/jpeg' }));
        const { id } = await send<{ id: string }>('/api/shop/admin/photos', { method: 'POST', body: form });
        fresh.current.add(id);
        ids.push(id);
      }
    } catch (e) {
      setNote({ text: (e as Error).message, bad: true });
    }
    setUploading(false);
    return ids;
  };

  const save = async () => {
    const ok = shopSiteSchema.safeParse(draft.site);
    if (!ok.success) {
      const [at, group] = ok.error.issues[0].path;
      if (at === 'texts') setTab('text');
      setNote({ text: at === 'texts' ? `공방 글 「${GROUPS[group as keyof ShopTexts]}」에 비어 있는 칸이 있어요.` : '저장할 수 없는 값이 있어요. 되돌린 뒤 다시 해 주세요.', bad: true });
      return;
    }
    const nameless = draft.works.find((w) => !w.title.trim());
    if (nameless) {
      setTab('works');
      setNote({ text: `「${savedTitles.get(nameless.id)}」 작품의 이름이 비어 있어요.`, bad: true });
      return;
    }
    setSaving(true);
    setNote(null);
    try {
      // 고친 작품만 보낸다 — 이 창을 열어 둔 사이 뜨개노트에서 고친 이름을 예전 이름으로 덮지 않게
      const works = draft.works
        .filter((w) => workChanged(w, savedWorks.get(w.id)))
        .map(({ id, on, intro, title }) => ({ id, on, intro, ...(title !== savedTitles.get(id) ? { title } : {}) }));
      const next = await send<State>('/api/shop/admin/site', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site: draft.site, works }),
      });
      setSaved(next);
      setDraft(next);
      sweep(usedPhotoIds(next.site));
      setNote({ text: '공방 사이트에 올렸어요.' });
    } catch (e) {
      setNote({ text: (e as Error).message, bad: true });
    }
    setSaving(false);
  };

  const reset = () => {
    setDraft(saved);
    setNote(null);
    sweep(usedPhotoIds(saved.site));
  };

  const logout = async () => {
    await fetch('/api/shop/admin/logout', { method: 'POST' });
    location.reload();
  };

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.inner}>
          <span className={styles.logo}>
            <img src="/brand/monic.png" alt="" />
            {SHOP.name}
            <em>관리</em>
          </span>
          <a
            className={styles.ghost}
            href="/shop"
            target="_blank"
            rel="noreferrer"
            onClick={(e) => {
              // 공방 주소에서는 첫 화면이 / 다 (로컬 · 미리 보기에서는 /shop)
              if (location.origin === SHOP.url) e.currentTarget.href = '/';
            }}
          >
            사이트 보기 <ExternalLink aria-hidden />
          </a>
          <button className={styles.ghost} type="button" onClick={logout} aria-label="로그아웃">
            <LogOut aria-hidden /> <span className={styles.hideSm}>로그아웃</span>
          </button>
        </div>
        <nav className={`${styles.inner} ${styles.tabs}`}>
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-current={t.key === tab ? 'page' : undefined}
              onClick={() => {
                setTab(t.key);
                window.scrollTo(0, 0);
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className={styles.inner}>
        {tab === 'photos' && <PhotosTab site={draft.site} works={works.filter((w) => w.on)} onHero={(hero) => setSite({ hero })} onGallery={(gallery) => setSite({ gallery })} upload={upload} busy={uploading} />}
        {tab === 'works' && (
          <WorksTab
            works={works}
            savedTitles={savedTitles}
            kinds={draft.site.kinds}
            workKinds={draft.site.workKinds}
            onOrder={(workOrder) => setSite({ workOrder })}
            onKinds={(kinds, workKinds) => setSite({ kinds, workKinds })}
            onNote={(text) => setNote({ text })}
            onWork={(id, patch) => {
              setNote(null);
              setDraft((d) => ({ ...d, works: d.works.map((w) => (w.id === id ? { ...w, ...patch } : w)) }));
            }}
          />
        )}
        {tab === 'text' && <TextTab texts={draft.site.texts} onChange={(texts) => setSite({ texts })} />}
      </main>

      {leaving && (
        <LeaveDialog
          onStay={() => setLeaving(false)}
          onLeave={() => {
            goOut.current = true;
            sweep(usedPhotoIds(saved.site));
            setDraft(saved);
            setLeaving(false);
            // 창이 쓰던 기록 칸이 빠진 뒤에 이전 페이지로
            setTimeout(() => history.back(), 150);
            setTimeout(() => (goOut.current = false), 1500);
          }}
        />
      )}

      <div className={styles.savebar}>
        {note && (
          <div role="status" className={`${styles.note} ${note.bad ? styles.noteBad : ''}`}>
            {note.text}
          </div>
        )}
        <div className={styles.inner}>
          <span>{changes ? `바꾼 곳 ${changes}군데` : '바꾼 곳이 없어요'}</span>
          <button type="button" className={styles.ghost} disabled={!changes || saving} onClick={reset}>
            되돌리기
          </button>
          <button type="button" className={styles.primary} disabled={!changes || saving || uploading} onClick={save}>
            {saving ? (
              '올리는 중…'
            ) : (
              <>
                저장하고&nbsp;<span className={styles.hideSm}>사이트에&nbsp;</span>올리기
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/** 저장하지 않고 나가려 할 때 */
function LeaveDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  useBackLayer(onStay);
  return (
    <div className={styles.dim} onClick={(e) => e.target === e.currentTarget && onStay()}>
      <div className={`${styles.dialog} ${styles.leave}`} role="alertdialog" aria-modal="true" aria-label="저장하지 않은 내용이 있어요">
        <b>저장하지 않은 내용이 있어요</b>
        <p>지금 나가면 고친 내용이 사라져요.</p>
        <div className={styles.leaveBtns}>
          <button type="button" className={styles.ghost} onClick={onLeave}>
            저장하지 않고 나가기
          </button>
          <button type="button" className={styles.primary} autoFocus onClick={onStay}>
            계속 고치기
          </button>
        </div>
      </div>
    </div>
  );
}
