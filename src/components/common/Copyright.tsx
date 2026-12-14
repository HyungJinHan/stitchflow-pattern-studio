'use client';

import { cn } from '@/lib/utils';

const OWNER = 'HyungJinHan';

/**
 * «© 2026 HyungJinHan» — GitHub 아래쪽 표기처럼. 연도는 지금 날짜에서 읽어 해마다 저절로 바뀐다.
 * (서버에서 그린 연도와 브라우저 연도가 새해 자정 무렵 다를 수 있어 hydration 경고를 끈다)
 */
export function Copyright({ className }: { className?: string }) {
  return (
    <footer className={cn('py-5 text-center text-xs text-muted-foreground', className)}>
      © <span suppressHydrationWarning>{new Date().getFullYear()}</span>{' '}
      <a href={`https://github.com/${OWNER}`} target="_blank" rel="noreferrer" className="text-muted-foreground no-underline hover:text-foreground hover:underline">
        {OWNER}
      </a>
    </footer>
  );
}
