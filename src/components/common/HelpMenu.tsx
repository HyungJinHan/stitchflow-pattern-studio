'use client';

import { CircleHelp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  shortcut?: string;
  onSelect: () => void;
}

/**
 * 오른쪽 위 «?» 도움말 (GitHub · Figma 방식) — 프로필 옆.
 * 오른쪽 아래 구석은 알림 · 도안 아래 정보줄 자리라 비워 둔다.
 */
export function HelpMenu({ items }: { items: HelpItem[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* 아이콘만 있으면 눌러지는 버튼으로 안 보여서 «도움말» 글자를 붙인 고스트 버튼 (모바일은 아이콘만) */}
        <Button
          variant="ghost"
          aria-label="도움말"
          title="도움말 (Shift + /)"
          className="gap-1.5 px-2 data-[state=open]:bg-accent max-sm:size-8 max-sm:px-0"
        >
          <CircleHelp className="size-[17px]" />
          <span className="max-sm:hidden">도움말</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {items.map((it) => (
          <DropdownMenuItem key={it.label} onSelect={it.onSelect}>
            <it.icon />
            {it.label}
            {it.shortcut && <DropdownMenuShortcut className="tracking-normal">{it.shortcut}</DropdownMenuShortcut>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
