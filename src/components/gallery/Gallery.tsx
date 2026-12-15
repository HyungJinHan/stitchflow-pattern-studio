'use client';

import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useMemo, useState } from 'react';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';
import { useGallery } from '@/hooks/useGallery';
import { useTheme } from '@/hooks/useTheme';
import { filterProjects, galleryStats, SORT_LABEL, type GallerySort as Sort } from '@/lib/gallery';
import { IssueDialog } from '@/components/dialogs/IssueDialog';
import { useInquiryBadge } from '@/hooks/useInquiryBadge';
import { Copyright } from '@/components/common/Copyright';
import { WhatsNewDialog } from '@/components/dialogs/WhatsNewDialog';
import { useReleaseNotice } from '@/hooks/useReleaseNotice';
import { toast } from 'sonner';
import { GalleryHeader } from './GalleryHeader';
import { GallerySkeleton } from './GallerySkeleton';
import { GalleryStats } from './GalleryStats';
import { ProjectCard } from './ProjectCard';
import styles from './Gallery.module.css';

/** 메인: 전체 작품 종합 정리 화면 */
export function Gallery() {
  const { theme, toggle } = useTheme();
  const { items, config, me, online, error, loadError, busy, loadList, create, remove } = useGallery();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [issueOpen, setIssueOpen] = useState(false);
  const inquiryCount = useInquiryBadge();
  const news = useReleaseNotice();

  const shown = useMemo(() => (items ? filterProjects(items, query, sort) : []), [items, query, sort]);
  const stats = useMemo(() => galleryStats(items ?? []), [items]);

  return (
    <div className={styles.page}>
      <GalleryHeader
        config={config}
        me={me}
        theme={theme}
        onToggleTheme={toggle}
        onCreate={create}
        creating={busy}
        onIssue={() => setIssueOpen(true)}
        onWhatsNew={news.show}
        newsDot={news.unseen}
        inquiryCount={inquiryCount}
      />

      <main className={styles.main}>
        <GalleryStats stats={stats} loading={!items && !loadError} unknown={!items} />

        <div className={styles.toolbar}>
          <Input
            className="h-9 w-auto flex-[1_1_240px] bg-background text-sm"
            type="search"
            placeholder="작품 이름이나 파츠 이름으로 찾기"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="작품 검색"
          />
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger className="h-9 bg-background text-sm text-foreground" aria-label="정렬">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {(Object.keys(SORT_LABEL) as Sort[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {SORT_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {!items && !loadError && <GallerySkeleton />}

        {!items && loadError && (
          <div className={styles.listError}>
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
              <Button type="button" onClick={loadList}>
                ↻ 다시 떠 보기
              </Button>
            </ErrorScreen>
          </div>
        )}

        {items && items.length === 0 && (
          <div className={styles.empty}>
            <p>아직 작품이 없어요.</p>
            <Button onClick={create} disabled={busy}>
              첫 작품 만들기
            </Button>
          </div>
        )}

        {items && items.length > 0 && shown.length === 0 && <p className={styles.empty}>«{query}» 에 맞는 작품이 없습니다.</p>}

        {shown.length > 0 && (
          <ul className={styles.grid}>
            {shown.map((p) => (
              <ProjectCard key={p.id} item={p} onRemove={remove} />
            ))}
          </ul>
        )}
      </main>
      <Copyright className="mt-auto" />
      <IssueDialog
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        patternContext=""
        onDone={(m) => toast.success(m)}
      />
      <WhatsNewDialog open={news.open} onClose={news.close} />
    </div>
  );
}
