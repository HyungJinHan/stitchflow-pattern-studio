'use client';

import { KeyRound, LogOut, Moon, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Hint } from './Hint';
import type { Me } from '@/lib/client/api';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/** 오른쪽 위 프로필 (GitHub · YouTube 방식): 다크 모드 · 비밀번호 변경 · 로그아웃 */
export function ProfileMenu({
  me,
  theme,
  onToggleTheme,
  onNavigate,
  onLogout,
}: {
  me: Me | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  /** 다른 화면으로 (작품 화면에선 저장 안 된 내용이 있으면 먼저 묻는다) */
  onNavigate?: (href: string) => void;
  onLogout?: () => void;
}) {
  const router = useRouter();
  const t = useTranslations('profile');
  const go = onNavigate ?? ((href: string) => router.push(href));
  const name = me?.username;
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <Hint label={name ? t('hintNamed', { name }) : t('hint')} suppress={open}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="grid size-8 cursor-pointer place-items-center rounded-full border border-border bg-accent text-[13px] font-bold text-primary"
            aria-label={t('menuLabel')}
          >
            {name ? name.slice(0, 1).toUpperCase() : <User className="size-4" />}
          </button>
        </DropdownMenuTrigger>
      </Hint>
      <DropdownMenuContent align="end" className="w-56">
        {name && <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t('signedIn', { name })}</DropdownMenuLabel>}
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault(); // 메뉴를 닫지 않고 바로 바뀌는 걸 보여준다
            onToggleTheme();
          }}
        >
          <Moon />
          {t('dark')}
          <Switch checked={theme === 'dark'} className="pointer-events-none ml-auto" tabIndex={-1} aria-hidden />
        </DropdownMenuItem>
        {name && (
          <>
            <DropdownMenuItem onSelect={() => go('/account/password')}>
              <KeyRound />
              {t('password')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onLogout?.()}>
              <LogOut />
              {t('logout')}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
