'use client';

import { KeyRound, LogOut, Moon, Settings, User } from 'lucide-react';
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
          {/* 마우스를 올리거나(키보드로 고르거나) 메뉴가 열리면 첫 글자가 톱니로 바뀌어 «설정이 들어 있는 버튼» 임을 알린다 */}
          <button
            type="button"
            className="group relative grid size-8 cursor-pointer place-items-center overflow-hidden rounded-full border border-border bg-accent text-[13px] font-bold text-primary"
            aria-label={t('menuLabel')}
          >
            <span className="col-start-1 row-start-1 grid place-items-center transition-[opacity,transform] duration-200 group-hover:scale-50 group-hover:opacity-0 group-focus-visible:scale-50 group-focus-visible:opacity-0 group-aria-expanded:scale-50 group-aria-expanded:opacity-0 motion-reduce:transition-none">
              {name ? name.slice(0, 1).toUpperCase() : <User className="size-4" />}
            </span>
            <Settings
              aria-hidden
              className="col-start-1 row-start-1 size-4 -rotate-90 scale-50 opacity-0 transition-[opacity,transform] duration-300 group-hover:rotate-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:rotate-0 group-focus-visible:scale-100 group-focus-visible:opacity-100 group-aria-expanded:rotate-0 group-aria-expanded:scale-100 group-aria-expanded:opacity-100 motion-reduce:transition-none"
            />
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
