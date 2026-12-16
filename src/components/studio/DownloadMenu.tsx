'use client';

import { Download, FileImage, FileText, PenTool, Printer } from 'lucide-react';
import type { ExportKind } from '@/hooks/useChartExport';
import { useState } from 'react';
import { Hint } from '@/components/common/Hint';
import { useIsMac } from '@/hooks/useIsMac';
import { shortcutText } from '@/lib/client/shortcuts';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const ITEMS: { kind: ExportKind; icon: typeof FileImage; title: string; desc: string }[] = [
  { kind: 'png', icon: FileImage, title: '이미지 (PNG)', desc: '사진 · 메신저로 보내기' },
  { kind: 'pdf', icon: FileText, title: 'PDF', desc: 'A4 한 장' },
  { kind: 'svg', icon: PenTool, title: 'SVG', desc: '편집 프로그램용' },
];

/** «⬇ 내려받기 ▾» — 도안을 파일로 받기 · 인쇄 (작품 «저장»과 헷갈리지 않게 이름을 나눔) */
export function DownloadMenu({
  exporting,
  onExport,
  onPrint,
  partName,
}: {
  exporting: boolean;
  onExport: (kind: ExportKind) => void;
  onPrint: (scope: 'all' | 'part') => void;
  /** 파츠가 둘 이상일 때만 — «지금 파츠만 인쇄» */
  partName: string | null;
}) {
  const mac = useIsMac();
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <Hint label="도안을 이미지 · PDF · SVG로 받거나 인쇄" suppress={open}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" disabled={exporting} aria-label="내려받기">
            <Download />
            <span className="max-sm:hidden">{exporting ? '만드는 중…' : '내려받기 ▾'}</span>
          </Button>
        </DropdownMenuTrigger>
      </Hint>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">지금 파츠 도안을 파일로</DropdownMenuLabel>
        {ITEMS.map((it) => (
          <DropdownMenuItem key={it.kind} onSelect={() => onExport(it.kind)}>
            <it.icon />
            <span className="whitespace-nowrap">{it.title}</span>
            <DropdownMenuShortcut className="tracking-normal">{it.desc}</DropdownMenuShortcut>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">인쇄 (A4)</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => onPrint('all')}>
          <Printer />
          <span className="whitespace-nowrap">모든 파츠</span>
          <DropdownMenuShortcut>{shortcutText('print', mac)}</DropdownMenuShortcut>
        </DropdownMenuItem>
        {partName && (
          <DropdownMenuItem onSelect={() => onPrint('part')}>
            <Printer />
            <span className="truncate">지금 파츠만 · {partName}</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
