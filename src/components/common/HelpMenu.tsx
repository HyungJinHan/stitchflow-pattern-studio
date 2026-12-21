'use client';

import { CircleHelp } from 'lucide-react';
import { useState } from 'react';
import { Hint } from './Hint';
import { Keys } from './Keys';
import { useTranslations } from 'next-intl';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export interface HelpItem {
  icon: LucideIcon;
  label: string;
  /** 오른쪽 끝 흐린 글 (예: 버전) */
  shortcut?: string;
  /** 오른쪽 끝 단축키 (키 상자) */
  keys?: string[];
  /** 아직 안 본 새 소식 같은 것 — 항목 옆에 파란 점 */
  dot?: boolean;
  /** 새 답변 수 같은 것 — 오른쪽 끝에 빨간 숫자 (단축키 자리) */
  count?: number;
  /** count 가 있을 때 말풍선에 붙일 말 (예: «새 답변이 있어요») */
  countHint?: string;
  /** 오른쪽 끝 파란 뱃지 (예: NEW) */
  badge?: string;
  onSelect: () => void;
}

/**
 * 오른쪽 위 «?» 도움말 (GitHub · Figma 방식) — 프로필 옆.
 * 오른쪽 아래 구석은 알림 · 도안 아래 정보줄 자리라 비워 둔다.
 */
export function HelpMenu({ items, hint: hintProp }: { items: HelpItem[]; hint?: string }) {
  const t = useTranslations('help');
  const hint = hintProp ?? t('label');
  const counted = items.find((it) => (it.count ?? 0) > 0);
  const dot = items.some((it) => it.dot);
  // 새 답변(빨강)이 새 소식(파랑)보다 먼저 — 둘 다 있으면 ? 점은 빨강
  const note = counted ? (counted.countHint ?? t('attention')) : dot ? t('newsDot') : null;
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <Hint label={note ? `${hint} · ${note}` : hint} suppress={open}>
        <DropdownMenuTrigger asChild>
          {/* 아이콘만 있으면 눌러지는 버튼으로 안 보여서 «도움말» 글자를 붙인 고스트 버튼 (모바일은 아이콘만).
              말풍선이 data-state 를 덮어쓰므로 열림 표시는 aria-expanded 로 */}
          <Button
            variant="ghost"
            aria-label={note ? t('withNote', { note }) : t('label')}
            className="gap-1.5 px-2 aria-expanded:bg-accent max-sm:size-8 max-sm:px-0"
          >
            {/* 새 소식 점은 ? 아이콘 오른쪽 위에 붙인다 (알림 배지 위치) */}
            <span className="relative inline-flex">
              <CircleHelp className="size-[17px]" />
              {note && (
                <span
                  aria-hidden
                  className={cn('absolute -top-0.5 -right-0.5 size-2 rounded-full ring-2 ring-background', counted ? 'bg-destructive' : 'bg-primary')}
                />
              )}
            </span>
            <span className="max-sm:hidden">{t('label')}</span>
          </Button>
        </DropdownMenuTrigger>
      </Hint>
      <DropdownMenuContent align="end" className="w-60">
        {items.map((it) => (
          <DropdownMenuItem key={it.label} onSelect={it.onSelect}>
            <it.icon />
            {it.label}
            {it.dot && <span aria-label={t('newsIn')} className="size-1.5 rounded-full bg-primary" />}
            {it.badge ? (
              <span className="ml-auto rounded-full bg-primary px-[7px] py-[2px] text-[10px] font-bold leading-[1.3] tracking-[0.03em] text-primary-foreground">{it.badge}</span>
            ) : (it.count ?? 0) > 0 ? (
              <span
                aria-label={it.countHint ? t('countWith', { hint: it.countHint, count: it.count ?? 0 }) : t('count', { count: it.count ?? 0 })}
                className="ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-[5px] text-[11px] font-semibold leading-none text-white tabular-nums"
              >
                {/* 숫자 글자 상자를 대문자 높이로 잘라 위아래 가운데에 (글꼴마다 위아래 여백이 달라 숫자가 뜨는 것 방지) */}
                <span className="[text-box:trim-both_cap_alphabetic]">{it.count! > 99 ? '99+' : it.count}</span>
              </span>
            ) : (
              (it.keys || it.shortcut) && (
                <DropdownMenuShortcut className="tracking-normal">{it.keys ? <Keys keys={it.keys} /> : it.shortcut}</DropdownMenuShortcut>
              )
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
