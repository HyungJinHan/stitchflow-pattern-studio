'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { ChartCanvas } from '@/components/chart/ChartCanvas';
import { Dialog } from '@/components/dialogs/Dialog';
import { partContext } from '@/lib/crochet/join';
import { computeLayout } from '@/lib/crochet/layout';
import { parsePattern } from '@/lib/crochet/parser';
import { PROJECT_TEMPLATES, projectFromTemplate, type ProjectTemplate } from '@/lib/crochet/templates';
import styles from './NewProjectDialog.module.css';

type Key = ProjectTemplate['key'];

/** «새 작품» — 첫 도안 바탕을 고른다 (파츠 묶음째로 시작) */
export function NewProjectDialog({ open, busy, onClose, onPick }: { open: boolean; busy: boolean; onClose: () => void; onPick: (key: Key) => void }) {
  const t = useTranslations('gallery');
  return (
    <Dialog open={open} onClose={onClose} title={t('template.title')} medium>
      <p className={styles.sub}>{t('template.sub')}</p>
      <ul className={styles.grid}>
        {PROJECT_TEMPLATES.map((tpl) => (
          <li key={tpl.key}>
            <button type="button" className={styles.card} disabled={busy} onClick={() => onPick(tpl.key)}>
              <Preview tplKey={tpl.key} />
              <span className={styles.body}>
                <b>{t(`template.name.${tpl.key}`)}</b>
                <span className={styles.parts}>{tpl.parts.map((p) => (p.qty && p.qty > 1 ? `${p.name} ×${p.qty}` : p.name)).join(' · ')}</span>
                <small>{t(`template.desc.${tpl.key}`)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

/** 바탕의 첫 파츠 도안 미리보기 (빈 작품은 빈 칸) */
function Preview({ tplKey }: { tplKey: Key }) {
  const t = useTranslations('gallery');
  const layout = useMemo(() => {
    const data = projectFromTemplate(tplKey);
    const part = data.parts[0];
    if (!part.text) return null;
    return computeLayout(parsePattern(part.text, partContext(data.parts, part.id)), { shape: part.shape, join: part.join, flatDir: part.flatDir });
  }, [tplKey]);
  return (
    <span className={styles.thumb} aria-hidden>
      {layout ? <ChartCanvas layout={layout} colors={{}} interactive={false} /> : <span className={styles.blank}>{t('template.blankThumb')}</span>}
    </span>
  );
}
