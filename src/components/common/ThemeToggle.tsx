'use client';

import { Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Hint } from './Hint';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/hooks/useTheme';

/**
 * 로그인 전 화면(소개 · 로그인)의 화면 모드 버튼 — 로그인한 뒤의 «내 계정 › 다크 모드» 와 같은 값을 쓴다.
 * 지금 어두우면 해, 밝으면 달을 보여 «누르면 이렇게 바뀐다» 를 알린다.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations('profile');
  const { theme, toggle } = useTheme();
  const label = theme === 'dark' ? t('toLight') : t('toDark');
  return (
    <Hint label={label}>
      <Button variant="ghost" size="icon" className={className} onClick={toggle} aria-label={label}>
        {theme === 'dark' ? <Sun /> : <Moon />}
      </Button>
    </Hint>
  );
}
