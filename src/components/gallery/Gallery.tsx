'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChartCanvas } from '@/components/chart/ChartCanvas';
import { Bone } from '@/components/feedback/Bone';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';
import { useOnline } from '@/hooks/useOnline';
import { useTheme } from '@/hooks/useTheme';
import { api, type AppConfig, type Me, type ProjectSummary } from '@/lib/client/api';
import { computeLayout } from '@/lib/crochet/layout';
import { parsePattern } from '@/lib/crochet/parser';
import { SHAPE_LABEL } from '@/lib/crochet/presets';
import { GallerySkeleton } from './GallerySkeleton';
import styles from './Gallery.module.css';

type Sort = 'recent' | 'title' | 'parts';

const SORT_LABEL: Record<Sort, string> = {
  recent: '최근 수정순',
  title: '이름순',
  parts: '파츠 많은 순',
};

const PARTS_SHOWN = 4;
const nf = new Intl.NumberFormat('ko-KR');

/** 메인: 전체 작품 종합 정리 화면 */
export function Gallery() {
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [items, setItems] = useState<ProjectSummary[] | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  /** 새 작품 · 삭제 같은 동작의 오류 (목록 위 한 줄) */
  const [error, setError] = useState<string | null>(null);
  /** 목록 자체를 못 불러온 오류 (목록 자리에 오류 화면) */
  const [loadError, setLoadError] = useState<string | null>(null);
  const online = useOnline();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [busy, setBusy] = useState(false);

  const loadList = useCallback(() => {
    setLoadError(null);
    api.listProjects().then(setItems, (e) => setLoadError(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(() => {
    loadList();
    api.config().then(setConfig, () => undefined);
    api.me().then(setMe, () => undefined);
  }, [loadList]);

  // 인터넷이 끊겨 못 불러왔다면, 다시 연결될 때 저절로 다시 불러온다
  useEffect(() => {
    if (online && loadError && !items) loadList();
  }, [online]);

  const shown = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    const list = q
      ? items.filter((p) => p.title.toLowerCase().includes(q) || p.digest.parts.some((x) => x.name.toLowerCase().includes(q)))
      : [...items];
    if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
    else if (sort === 'parts') list.sort((a, b) => b.digest.pieces - a.digest.pieces);
    else list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return list;
  }, [items, query, sort]);

  const stats = useMemo(() => {
    const list = items ?? [];
    return {
      projects: list.length,
      photos: list.filter((p) => p.photoUrl).length,
      kinds: list.reduce((n, p) => n + p.digest.kinds, 0),
      pieces: list.reduce((n, p) => n + p.digest.pieces, 0),
    };
  }, [items]);

  const create = async () => {
    setBusy(true);
    try {
      const p = await api.createProject('새 작품');
      router.push(`/projects/${p.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const remove = async (p: ProjectSummary) => {
    if (!confirm(`'${p.title}' 작품을 삭제할까요? 사진도 함께 지워지며 되돌릴 수 없습니다.`)) return;
    try {
      await api.deleteProject(p.id);
      setItems((list) => list?.filter((x) => x.id !== p.id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.brand}>
          <span className={styles.logo}>🧶 뜨개노트</span>
          <span className={styles.sub}>내 도안 모음</span>
          {config?.storage === 'file' && (
            <span className={styles.devBadge} title="Supabase 환경변수가 없어 .data/ 폴더에 저장 중">
              로컬 파일 저장
            </span>
          )}
        </div>
        <div className={styles.actions}>
          <button className="btn" onClick={toggle}>
            {theme === 'dark' ? '☀️ 라이트' : '🌙 다크'}
          </button>
          {me?.username && (
            <>
              <Link className="btn btn-ghost" href="/account/password" title="비밀번호 변경">
                👤 {me.username}
              </Link>
              <button
                className="btn btn-ghost"
                onClick={async () => {
                  await api.logout();
                  location.href = '/login';
                }}
              >
                로그아웃
              </button>
            </>
          )}
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.stats} aria-label="전체 요약">
          <Stat loading={!items && !loadError} unknown={!items} label="작품" value={stats.projects} />
          <Stat loading={!items && !loadError} unknown={!items} label="완성 사진" value={stats.photos} />
          <Stat loading={!items && !loadError} unknown={!items} label="파츠 종류" value={stats.kinds} />
          <Stat loading={!items && !loadError} unknown={!items} label="전체 조각" value={stats.pieces} />
        </section>

        <div className={styles.toolbar}>
          <input
            className={styles.search}
            type="search"
            placeholder="작품 이름이나 파츠 이름으로 찾기"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="작품 검색"
          />
          <select className={styles.sort} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="정렬">
            {(Object.keys(SORT_LABEL) as Sort[]).map((k) => (
              <option key={k} value={k}>
                {SORT_LABEL[k]}
              </option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={create} disabled={busy}>
            + 새 작품
          </button>
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {!items && !loadError && <GallerySkeleton />}

        {!items && loadError && (
          <ErrorScreen
            compact
            art="tangled"
            code={online ? '500' : undefined}
            title={online ? '작품 목록을 불러오지 못했어요' : '인터넷 연결이 끊겼어요'}
            message={
              online ? (
                <>
                  <p>잠시 뒤 다시 떠 보세요. 저장된 작품은 그대로 있어요.</p>
                  <p>{loadError}</p>
                </>
              ) : (
                <p>연결되면 목록을 저절로 다시 불러올게요.</p>
              )
            }
          >
            <button type="button" className="btn btn-primary" onClick={loadList}>
              ↻ 다시 떠 보기
            </button>
          </ErrorScreen>
        )}

        {items && items.length === 0 && (
          <div className={styles.empty}>
            <p>아직 작품이 없어요.</p>
            <button className="btn btn-primary" onClick={create} disabled={busy}>
              첫 작품 만들기
            </button>
          </div>
        )}

        {items && items.length > 0 && shown.length === 0 && <p className={styles.empty}>«{query}» 에 맞는 작품이 없습니다.</p>}

        <ul className={styles.grid}>
          {shown.map((p) => (
            <li key={p.id} className={styles.card}>
              <Link href={`/projects/${p.id}`} className={styles.cardLink} aria-label={`${p.title} 열기`}>
                <Thumb item={p} />
                <div className={styles.body}>
                  <div className={styles.titleRow}>
                    <h2 className={styles.title}>{p.title}</h2>
                    {p.digest.hasError && (
                      <span className={styles.warn} title="콧수가 맞지 않는 단이 있습니다">
                        ⚠ 확인 필요
                      </span>
                    )}
                  </div>
                  <p className={styles.meta}>
                    파츠 {p.digest.kinds}종 · 조각 {p.digest.pieces}개 · 약 {nf.format(p.digest.totalStitches)}코
                  </p>
                  <ul className={styles.parts}>
                    {p.digest.parts.slice(0, PARTS_SHOWN).map((x) => (
                      <li key={x.id} className={x.hasError ? styles.partErr : undefined}>
                        <span className={styles.partName}>
                          {x.name}
                          {x.qty > 1 && <b> ×{x.qty}</b>}
                        </span>
                        <span className={styles.partInfo}>
                          {SHAPE_LABEL[x.shape]} · {x.rounds}단 · 마지막 {x.lastStitches}코
                        </span>
                      </li>
                    ))}
                    {p.digest.parts.length > PARTS_SHOWN && (
                      <li className={styles.more}>외 {p.digest.parts.length - PARTS_SHOWN}개 파츠</li>
                    )}
                  </ul>
                  <time className={styles.date} dateTime={p.updatedAt}>
                    {new Date(p.updatedAt).toLocaleDateString('ko-KR')} 수정
                  </time>
                </div>
              </Link>
              <button className={styles.del} title="작품 삭제" aria-label={`${p.title} 삭제`} onClick={() => remove(p)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

function Stat({ label, value, loading, unknown }: { label: string; value: number; loading?: boolean; unknown?: boolean }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>{loading ? <Bone w={36} h={26} /> : unknown ? '–' : nf.format(value)}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

/** 완성 사진이 있으면 사진, 없으면 첫 파츠의 기호 도안 미리보기 */
function Thumb({ item }: { item: ProjectSummary }) {
  const layout = useMemo(() => {
    if (item.photoUrl || !item.preview) return null;
    try {
      return computeLayout(parsePattern(item.preview.text), { shape: item.preview.shape, join: item.preview.join });
    } catch {
      return null;
    }
  }, [item.photoUrl, item.preview]);

  if (item.photoUrl) {
    return (
      <div className={styles.thumb}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 로그인 쿠키가 필요한 비공개 사진이라 next/image 최적화를 쓰지 않는다 */}
        <img src={item.thumbUrl ?? item.photoUrl} alt={`${item.title} 완성 사진`} loading="lazy" />
        <span className={styles.thumbTag}>📷 완성 사진</span>
      </div>
    );
  }
  return (
    <div className={`${styles.thumb} ${styles.thumbChart}`}>
      {layout && layout.rounds.length > 0 ? (
        <ChartCanvas layout={layout} colors={item.preview?.colors ?? {}} interactive={false} />
      ) : (
        <span className={styles.noPreview}>도안 없음</span>
      )}
      {item.digest.parts[0] && <span className={styles.thumbTag}>도안 · {item.digest.parts[0].name}</span>}
    </div>
  );
}
