'use client';

import { CircleHelp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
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
        <button
          type="button"
          aria-label="도움말"
          title="도움말 (Shift + /)"
          className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <CircleHelp className="size-[18px]" />
        </button>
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
