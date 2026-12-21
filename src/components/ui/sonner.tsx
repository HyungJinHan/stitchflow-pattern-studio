'use client';

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

/** 앱 테마(<html data-theme>)를 따라간다 — shadcn 원본은 next-themes 를 쓰지만 이 앱은 자체 테마 */
function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => mo.disconnect();
}
const getTheme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = useSyncExternalStore(subscribe, getTheme, () => 'light' as const);

  return (
    <Sonner
      theme={theme}
      richColors
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          '--normal-bg': 'var(--panel)',
          '--normal-text': 'var(--text)',
          '--normal-border': 'var(--border)',
          '--border-radius': '10px',
          // 성공 초록 · 실패 빨강 · 대기 노랑 — 앱 「콧수 검증」 띠와 같은 색 (라이트/다크 함께)
          '--success-bg': 'color-mix(in srgb, var(--ok) 14%, var(--panel))',
          '--success-border': 'color-mix(in srgb, var(--ok) 35%, var(--panel))',
          '--success-text': 'var(--ok)',
          '--error-bg': 'color-mix(in srgb, var(--err) 12%, var(--panel))',
          '--error-border': 'color-mix(in srgb, var(--err) 35%, var(--panel))',
          '--error-text': 'var(--err)',
          '--warning-bg': 'color-mix(in srgb, var(--warn) 14%, var(--panel))',
          '--warning-border': 'color-mix(in srgb, var(--warn) 35%, var(--panel))',
          '--warning-text': 'var(--warn)',
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
