'use client';

import { CircleHelp } from 'lucide-react';
import { useState } from 'react';
import { Hint } from './Hint';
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
export function HelpMenu({ items, hint = '도움말' }: { items: HelpItem[]; hint?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <Hint label={hint} suppress={open}>
        <DropdownMenuTrigger asChild>
          {/* 아이콘만 있으면 눌러지는 버튼으로 안 보여서 «도움말» 글자를 붙인 고스트 버튼 (모바일은 아이콘만).
              말풍선이 data-state 를 덮어쓰므로 열림 표시는 aria-expanded 로 */}
          <Button
            variant="ghost"
            aria-label="도움말"
            className="gap-1.5 px-2 aria-expanded:bg-accent max-sm:size-8 max-sm:px-0"
          >
            <CircleHelp className="size-[17px]" />
            <span className="max-sm:hidden">도움말</span>
          </Button>
        </DropdownMenuTrigger>
      </Hint>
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
