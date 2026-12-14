'use client';

import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { api } from '@/lib/client/api';
import { preparePhoto } from '@/lib/client/image';
import type { Project } from '@/lib/crochet/types';
import { Dialog } from './Dialog';
import styles from './Dialog.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
  project: Project;
  onUpdated: (p: Project) => void;
}

export function PhotoDialog({ open, onClose, project, onUpdated }: Props) {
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
    <Dialog open={open} onClose={onClose} title="완성 사진">
      <div className={styles.photoBox}>
        {project.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={project.photoUrl} alt={`${project.title} 완성 사진`} />
        ) : (
          <p className={styles.dim}>아직 사진이 없습니다. 도안 출력 시 함께 인쇄됩니다.</p>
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
            사진 삭제
          </Button>
        )}
        <Button asChild>
<label>
          {busy ? '올리는 중…' : project.photoUrl ? '사진 바꾸기' : '사진 올리기'}
          <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
        </label>
</Button>
      </div>
    </Dialog>
  );
}
