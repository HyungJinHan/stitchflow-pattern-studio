'use client';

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
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && !busy && onStay()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>저장하지 않은 수정이 있어요</AlertDialogTitle>
          <AlertDialogDescription>이 작품에서 바꾼 도안 · 제목을 아직 저장하지 않았어요.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>머무르기</AlertDialogCancel>
          <Button variant="outline" onClick={onDiscardAndGo} disabled={busy}>
            저장하지 않고 이동
          </Button>
          <Button onClick={onSaveAndGo} disabled={busy}>
            {busy ? '저장 중…' : '저장하고 이동'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
