'use client';

import { Camera } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import type { Project } from '@/lib/crochet/types';
import styles from './Studio.module.css';
import panel from '@/components/editor/Panel.module.css';

/** 왼쪽 패널 맨 위 «작품» 칸 — 완성 사진은 작품의 일부라 여기서 바로 보이게 */
export function WorkCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const src = project.thumbUrl ?? project.photoUrl;
  const t = useTranslations('work');
  return (
    <section className={panel.section}>
      <div className={panel.sectionTitle}>
        <span>{t('title')}</span>
      </div>
      <div className={styles.work}>
        <button type="button" className={styles.workThumb} onClick={onOpen} data-tip={t('thumbTip')}>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={t('photoAlt', { title: project.title })} />
          ) : (
            <Camera className="size-5" />
          )}
        </button>
        <div className={styles.workInfo}>
          {src ? t('hasPhoto') : t('noPhoto')}
          <Button variant="outline" size="sm" onClick={onOpen}>
            {src ? t('view') : t('upload')}
          </Button>
        </div>
      </div>
    </section>
  );
}
