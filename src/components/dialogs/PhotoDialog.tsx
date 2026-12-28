'use client';

import { AppPhoto } from '@/components/common/AppPhoto';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { api } from '@/lib/client/api';
import { preparePhoto } from '@/lib/client/image';
import type { Project } from '@/lib/crochet/types';
import { Dialog } from './Dialog';
import styles from './Dialog.module.css';
import { useTranslations } from 'next-intl';

interface Props {
  open: boolean;
  onClose: () => void;
  project: Project;
  onUpdated: (p: Project) => void;
}

export function PhotoDialog({ open, onClose, project, onUpdated }: Props) {
  const t = useTranslations('photo');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const { photo, thumb } = await preparePhoto(file);
      onUpdated(await api.uploadPhoto(project.id, photo, thumb));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('title')}>
      <div className={styles.photoBox}>
        {project.photoUrl ? (
          <AppPhoto emptyStyle={{ width: '100%', height: 220 }} src={project.photoUrl} alt={t('alt', { title: project.title })} />
        ) : (
          <p className={styles.dim}>{t('none')}</p>
        )}
      </div>
      {err && <p className={styles.error}>{err}</p>}
      <div className={styles.actions}>
        {project.photoUrl && (
          <Button variant="ghost"
            type="button"
            disabled={busy}
            onClick={async () => onUpdated(await api.deletePhoto(project.id))}
          >
            {t('delete')}
          </Button>
        )}
        <Button asChild>
<label>
          {busy ? t('uploading') : project.photoUrl ? t('replace') : t('upload')}
          <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
        </label>
</Button>
      </div>
    </Dialog>
  );
}
