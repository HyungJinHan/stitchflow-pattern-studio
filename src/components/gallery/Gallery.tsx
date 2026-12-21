'use client';

import { useTranslations } from 'next-intl';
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
import { UpdateToast } from '@/components/common/UpdateToast';
import { useReleaseNotice } from '@/hooks/useReleaseNotice';
import { toast } from 'sonner';
import { GalleryHeader } from './GalleryHeader';
import { GallerySkeleton } from './GallerySkeleton';
import { GalleryStats } from './GalleryStats';
import { NewProjectDialog } from './NewProjectDialog';
import { ProjectCard } from './ProjectCard';
import styles from './Gallery.module.css';

/** 메인: 전체 작품 종합 정리 화면 */
export function Gallery() {
  const te = useTranslations('errors');
  const t = useTranslations('gallery');
  const { theme, toggle } = useTheme();
  const { items, config, me, online, error, loadError, busy, loadList, create, remove } = useGallery();
  const [query, setQuery] = useState('');
  /** 「새 작품」 바탕 고르기 창 */
  const [picking, setPicking] = useState(false);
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
        onCreate={() => setPicking(true)}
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
            placeholder={t('searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t('searchLabel')}
          />
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger className="h-9 bg-background text-sm text-foreground" aria-label={t('sortLabel')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {(Object.keys(SORT_LABEL) as Sort[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {t(`sort.${k}`)}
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
              codeLabel={te('code', { code: '500' })}
              title={online ? t('loadFailTitle') : t('offlineTitle')}
              message={
                online ? (
                  <>
                    <p>{t('loadFailBody')}</p>
                    <p>{loadError}</p>
                  </>
                ) : (
                  <p>{t('offlineBody')}</p>
                )
              }
            >
              <Button type="button" onClick={loadList}>
                {t('retry')}
              </Button>
            </ErrorScreen>
          </div>
        )}

        {items && items.length === 0 && (
          <div className={styles.empty}>
            <p>{t('empty')}</p>
            <Button onClick={() => setPicking(true)} disabled={busy}>
              {t('firstProject')}
            </Button>
          </div>
        )}

        {items && items.length > 0 && shown.length === 0 && <p className={styles.empty}>{t('noMatch', { query })}</p>}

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
      <UpdateToast open={news.toast} onMore={news.show} onClose={news.dismissToast} />
      <NewProjectDialog open={picking} busy={busy} onClose={() => setPicking(false)} onPick={(key) => void create(key)} />
    </div>
  );
}
