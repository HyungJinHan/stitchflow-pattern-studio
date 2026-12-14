'use client';

import { cn } from '@/lib/utils';
import { Dialog as UiDialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  children: React.ReactNode;
}

/** 앱 공통 창 — shadcn Dialog (ESC · 바깥 클릭 · 포커스 가두기 · 닫기 ✕) */
export function Dialog({ open, onClose, title, wide, children }: Props) {
  return (
    <UiDialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className={cn(
          'max-h-[calc(100dvh-2rem)] gap-3 overflow-y-auto px-5 pt-4 pb-5 text-[13.5px]',
          wide ? 'sm:max-w-[880px]' : 'sm:max-w-[460px]',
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
