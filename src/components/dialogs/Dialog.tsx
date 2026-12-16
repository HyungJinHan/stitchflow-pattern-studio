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
  /** 휴대폰 폭(640px 미만)에서는 화면 전체를 쓰고, 스크롤은 안쪽 내용이 맡는다 */
  fullOnMobile?: boolean;
  children: React.ReactNode;
  /** 닫힌 뒤 포커스를 돌려줄 때 (preventDefault 로 기본 동작을 막고 직접 옮길 수 있다) */
  onCloseAutoFocus?: (e: Event) => void;
}

/** 앱 공통 창 — shadcn Dialog (ESC · 바깥 클릭 · 포커스 가두기 · 닫기 ✕) */
export function Dialog({ open, onClose, title, wide, medium, fullOnMobile, children, onCloseAutoFocus }: Props) {
  return (
    <UiDialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        onCloseAutoFocus={onCloseAutoFocus}
        className={cn(
          'max-h-[calc(100dvh-2rem)] gap-3 overflow-y-auto px-5 pt-4 pb-5 text-[13.5px]',
          wide ? 'sm:max-w-[880px]' : medium ? 'sm:max-w-[720px]' : 'sm:max-w-[460px]',
          fullOnMobile &&
            'max-sm:inset-0 max-sm:flex max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:flex-col max-sm:gap-0 max-sm:overflow-hidden max-sm:rounded-none max-sm:border-0 max-sm:p-0',
        )}
      >
        <DialogHeader className={cn('pr-8', fullOnMobile && 'max-sm:px-4 max-sm:pt-3.5 max-sm:pb-2.5 max-sm:text-left')}>
          <DialogTitle className="text-[15px] font-bold">{title}</DialogTitle>
        </DialogHeader>
        <div className={cn('min-w-0', fullOnMobile && 'max-sm:min-h-0 max-sm:flex-1')}>{children}</div>
      </DialogContent>
    </UiDialog>
  );
}
