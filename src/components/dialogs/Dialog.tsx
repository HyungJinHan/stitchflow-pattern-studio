'use client';

import { cn } from '@/lib/utils';
import { Dialog as UiDialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** 넓은 창 (880px) — 작성법처럼 표 · 예시가 많은 창 */
  wide?: boolean;
  /** 중간 창 (720px) — 새 소식처럼 글이 긴 창 */
  medium?: boolean;
  children: React.ReactNode;
}

/** 앱 공통 창 — shadcn Dialog (ESC · 바깥 클릭 · 포커스 가두기 · 닫기 ✕) */
export function Dialog({ open, onClose, title, wide, medium, children }: Props) {
  return (
    <UiDialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className={cn(
          'max-h-[calc(100dvh-2rem)] gap-3 overflow-y-auto px-5 pt-4 pb-5 text-[13.5px]',
          wide ? 'sm:max-w-[880px]' : medium ? 'sm:max-w-[720px]' : 'sm:max-w-[460px]',
        )}
      >
        <DialogHeader className="pr-8">
          <DialogTitle className="text-[15px] font-bold">{title}</DialogTitle>
        </DialogHeader>
        <div className="min-w-0">{children}</div>
      </DialogContent>
    </UiDialog>
  );
}
