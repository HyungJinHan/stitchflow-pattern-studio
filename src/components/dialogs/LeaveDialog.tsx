'use client';

import { useTranslations } from 'next-intl';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

interface Props {
  open: boolean;
  busy: boolean;
  onSaveAndGo: () => void;
  onDiscardAndGo: () => void;
  onStay: () => void;
}

/** 저장 안 된 채로 다른 화면(전체 작품 · 다른 작품)으로 갈 때 묻는 창 (shadcn AlertDialog) */
export function LeaveDialog({ open, busy, onSaveAndGo, onDiscardAndGo, onStay }: Props) {
  const t = useTranslations('leave');
  const tc = useTranslations('common');
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && !busy && onStay()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('desc')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{t('stay')}</AlertDialogCancel>
          <Button variant="outline" onClick={onDiscardAndGo} disabled={busy}>
            {t('discard')}
          </Button>
          <Button onClick={onSaveAndGo} disabled={busy}>
            {busy ? tc('saving') : t('save')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
