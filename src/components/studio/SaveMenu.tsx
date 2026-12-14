'use client';

import { Button } from '@/components/ui/button';
import type { ExportKind } from '@/hooks/useChartExport';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const ITEMS: { kind: ExportKind; title: string; desc: string }[] = [
  { kind: 'png', title: 'PNG 이미지', desc: '사진처럼 보기 · 메신저로 보내기' },
  { kind: 'pdf', title: 'PDF 문서', desc: 'A4 한 장 · 인쇄용' },
  { kind: 'svg', title: 'SVG', desc: '확대해도 깨지지 않음 · 편집 프로그램용' },
];

/** «도안 저장 ▾» 메뉴 (shadcn DropdownMenu) */
export function SaveMenu({ exporting, onExport }: { exporting: boolean; onExport: (kind: ExportKind) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={exporting}>
          {exporting ? '저장 중…' : '도안 저장 ▾'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        {ITEMS.map((it) => (
          <DropdownMenuItem key={it.kind} className="flex-col items-start gap-0.5" onSelect={() => onExport(it.kind)}>
            <b className="text-[13px]">{it.title}</b>
            <small className="text-[11.5px] text-muted-foreground">{it.desc}</small>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
