'use client';
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpToLine, ExternalLink } from 'lucide-react';
import { pageCount, pageOf } from '@/lib/paging';
import { SHOWCASE_INTRO_MAX, WORK_TITLE_MAX, workYear, type ShopWork } from '@/lib/showcase';
import { HOME_WORKS, kindCounts, moveTo, newKindId, type ShopKind, type WorkKinds } from '@/lib/shopKinds';
import { ShopImg } from '../ShopImg';
import { AdminPager, MenuButton, SearchField } from './controls';
import { KindDialog, KindsCard } from './KindsCard';
import styles from './admin.module.css';

/** 관리 화면의 작품 사진 — 관리자만 열리는 주소라 숨긴 작품도 보인다 */
export const adminWorkPhoto = (w: Pick<ShopWork, 'id' | 'version'>, size: 'full' | 'thumb' = 'thumb') =>
  `/api/shop/admin/works/${w.id}/photo?v=${encodeURIComponent(w.version)}${size === 'thumb' ? '&size=thumb' : ''}`;

/** 이름으로 찾기 (띄어쓰기 · 대소문자는 가리지 않는다) */
const flat = (s: string) => s.toLowerCase().replace(/\s+/g, '');
export const findWorks = (works: ShopWork[], query: string, /** 저장된 이름 — 찾은 채로 이름을 고쳐도 목록에서 사라지지 않게 */ savedTitles?: Map<string, string>) => {
  const q = flat(query);
  return q ? works.filter((w) => flat(w.title).includes(q) || flat(savedTitles?.get(w.id) ?? '').includes(q)) : works;
};

const PAGE = 10;
/** 거르기 메뉴의 «모두» · «분류 없음» */
const ALL = 'all';
const NONE = 'none';

type Props = {
  /** 공개 · 숨김 모두, 정한 순서대로 */
  works: ShopWork[];
  savedTitles: Map<string, string>;
  kinds: ShopKind[];
  workKinds: WorkKinds;
  onWork: (id: string, patch: Partial<Pick<ShopWork, 'on' | 'intro' | 'title'>>) => void;
  onOrder: (ids: string[]) => void;
  onKinds: (kinds: ShopKind[], workKinds: WorkKinds) => void;
  /** 화면 아래 한 줄 알림 */
  onNote: (text: string) => void;
};

/** 공개 작품 — 이름 · 카테고리 · 보이기 · 짧은 소개 · 순서 */
export function WorksTab({ works, savedTitles, kinds, workKinds, onWork, onOrder, onKinds, onNote }: Props) {
  const [filter, setFilter] = useState(ALL);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  /** 열린 카테고리 창 — 작품 메뉴에서 새로 만들면 그 작품에 바로 넣는다 */
  const [editing, setEditing] = useState<{ kind: ShopKind | null; forWork?: string } | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  const counts = kindCounts(works, workKinds);
  const unsorted = works.filter((w) => !workKinds[w.id]).length;
  // 보고 있던 카테고리를 지웠으면 모두 보기로
  const picked = filter === ALL || filter === NONE || kinds.some((k) => k.id === filter) ? filter : ALL;
  const list = findWorks(works, query, savedTitles).filter((w) => picked === ALL || (workKinds[w.id] ?? NONE) === picked);
  const view = pageOf(list, page, PAGE);
  const ids = works.map((w) => w.id);
  const name = (id: string) => kinds.find((k) => k.id === id)?.name;

  const go = (p: number) => {
    setPage(p);
    bar.current?.scrollIntoView({ block: 'start' });
  };
  const step = (w: ShopWork, d: 1 | -1) => {
    const to = list.indexOf(w) + d;
    onOrder(moveTo(ids, w.id, list[to].id));
    // 쪽 끝에서 넘어가면 옮긴 작품을 따라간다
    setPage(pageCount(to + 1, PAGE));
  };
  const setKind = (id: string, kind: string) => {
    const { [id]: _old, ...rest } = workKinds;
    onKinds(kinds, kind === NONE ? rest : { ...rest, [id]: kind });
  };

  return (
    <>
      <div className={styles.lead}>
        <h1>공개 작품</h1>
        <p>완성 사진이 있는 작품이 나와요. 켠 작품이 이 순서대로 보이고, 앞의 {HOME_WORKS}개는 메인의 「최근에 뜬 작품」에도 나와요. 도안은 나가지 않아요. 여기서 이름을 고치면 뜨개노트의 작품 이름도 함께 바뀌어요.</p>
      </div>
      <KindsCard kinds={kinds} counts={counts} onOrder={(next) => onKinds(next, workKinds)} onEdit={(kind) => setEditing({ kind })} onAdd={() => setEditing({ kind: null })} />
      {works.length === 0 ? (
        <p className={styles.none}>완성 사진이 있는 작품이 아직 없어요. 뜨개노트에서 작품에 완성 사진을 올려 주세요.</p>
      ) : (
        <div className={styles.toolbar} ref={bar}>
          <MenuButton
            className={styles.filter}
            label="카테고리로 거르기"
            button={
              <>
                {picked === ALL ? '모든 카테고리' : (name(picked) ?? '분류 없음')} <small>{picked === ALL ? works.length : picked === NONE ? unsorted : (counts.get(picked) ?? 0)}</small>
              </>
            }
            value={picked}
            items={[{ id: ALL, label: '모든 카테고리', count: works.length }, ...kinds.map((k) => ({ id: k.id, label: k.name, count: counts.get(k.id) ?? 0 })), { id: NONE, label: '분류 없음', count: unsorted }]}
            onPick={(id) => {
              setFilter(id);
              setPage(1);
            }}
          />
          <SearchField
            value={query}
            onChange={(v) => {
              setQuery(v);
              setPage(1);
            }}
          />
        </div>
      )}
      {works.length > 0 && list.length === 0 && <p className={styles.none}>{query.trim() ? `«${query.trim()}» 이름의 작품이 없어요.` : '이 카테고리에는 작품이 없어요.'}</p>}
      <ul className={styles.works}>
        {view.items.map((w) => (
          <li key={w.id} className={w.on ? '' : styles.off}>
            <div className={styles.wthumb}>
              <ShopImg tone="day" src={adminWorkPhoto(w)} alt="" loading="lazy" />
            </div>
            <div className={styles.wbody}>
              <div className={styles.name}>
                <input value={w.title} placeholder="작품 이름" aria-label={`${savedTitles.get(w.id) ?? w.title} 이름`} aria-invalid={!w.title.trim()} maxLength={WORK_TITLE_MAX} onChange={(e) => onWork(w.id, { title: e.target.value })} />
                {!w.title.trim() && <p role="alert">작품 이름을 적어 주세요.</p>}
              </div>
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
              <div className={styles.kind}>
                <span>카테고리</span>
                <MenuButton
                  className={`${styles.kindPick} ${workKinds[w.id] ? '' : styles.kindNone}`}
                  label={`${w.title} 카테고리: ${name(workKinds[w.id]) ?? '분류 없음'}`}
                  button={name(workKinds[w.id]) ?? '분류 없음'}
                  value={workKinds[w.id] ?? NONE}
                  items={[...kinds.map((k) => ({ id: k.id, label: k.name })), { id: NONE, label: '분류 없음' }]}
                  onPick={(id) => setKind(w.id, id)}
                  extra={{ label: '+ 새 카테고리', run: () => setEditing({ kind: null, forWork: w.id }) }}
                />
              </div>
            </div>
            <div className={styles.wside}>
              <button type="button" className={`${styles.switch} ${w.on ? styles.switchOn : ''}`} role="switch" aria-checked={w.on} aria-label={`${w.title} 공방 사이트에 보이기`} onClick={() => onWork(w.id, { on: !w.on })}>
                <i />
              </button>
              <small>{w.on ? '보이는 중' : '숨김'}</small>
              <div className={styles.row}>
                <button
                  type="button"
                  aria-label={`${w.title} 맨 앞으로`}
                  title="맨 앞으로"
                  disabled={w.id === ids[0]}
                  onClick={() => {
                    onOrder(moveTo(ids, w.id, ids[0]));
                    onNote(`「${w.title}」 작품을 맨 앞으로 옮겼어요.`);
                  }}
                >
                  <ArrowUpToLine aria-hidden />
                </button>
                <button type="button" aria-label={`${w.title} 위로`} title="위로" disabled={w === list[0]} onClick={() => step(w, -1)}>
                  <ArrowUp aria-hidden />
                </button>
                <button type="button" aria-label={`${w.title} 아래로`} title="아래로" disabled={w === list.at(-1)} onClick={() => step(w, 1)}>
                  <ArrowDown aria-hidden />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <AdminPager page={view.page} pages={view.pages} onPage={go} note={`${list.length}점 중 ${view.from}~${view.to}`} />
      {editing && (
        <KindDialog
          kind={editing.kind}
          kinds={kinds}
          count={editing.kind ? (counts.get(editing.kind.id) ?? 0) : 0}
          onClose={() => setEditing(null)}
          onSave={(text) => {
            const { kind, forWork } = editing;
            if (kind) onKinds(kinds.map((k) => (k.id === kind.id ? { ...k, name: text } : k)), workKinds);
            else {
              const added = { id: newKindId(), name: text };
              onKinds([...kinds, added], forWork ? { ...workKinds, [forWork]: added.id } : workKinds);
            }
            setEditing(null);
          }}
          onRemove={() => {
            const gone = editing.kind!.id;
            onKinds(
              kinds.filter((k) => k.id !== gone),
              Object.fromEntries(Object.entries(workKinds).filter(([, k]) => k !== gone)),
            );
            setEditing(null);
          }}
        />
      )}
    </>
  );
}
