'use client';

import { FileImage, FileText, Link2, PenTool, Printer, Share } from 'lucide-react';
import type { ExportKind } from '@/hooks/useChartExport';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Hint } from '@/components/common/Hint';
import { useIsMac } from '@/hooks/useIsMac';
import { shortcutKeys } from '@/lib/client/shortcuts';
import { Keys } from '@/components/common/Keys';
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

const ITEMS: { kind: ExportKind; icon: typeof FileImage }[] = [
  { kind: 'png', icon: FileImage },
  { kind: 'pdf', icon: FileText },
  { kind: 'svg', icon: PenTool },
];

/** «내보내기 ▾» — 보기 전용 링크로 보내기 · 도안을 파일로 받기 · 인쇄 (작품 «저장»과 헷갈리지 않게 이름을 나눔) */
export function DownloadMenu({
  exporting,
  onExport,
  onPrint,
  onShare,
}: {
  exporting: boolean;
  onExport: (kind: ExportKind) => void;
  /** 인쇄 설정 창 열기 */
  onPrint: () => void;
  /** 보기 전용 링크 창 열기 */
  onShare: () => void;
}) {
  const mac = useIsMac();
  const t = useTranslations('download');
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <Hint label={t('hint')} suppress={open}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" disabled={exporting} aria-label={t('label')} className="max-sm:size-8 max-sm:px-0 max-sm:has-[>svg]:px-0">
            <Share />
            <span className="max-sm:hidden">{exporting ? t('making') : t('button')}</span>
          </Button>
        </DropdownMenuTrigger>
      </Hint>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t('linkSection')}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={onShare}>
          <Link2 />
          <span className="whitespace-nowrap">{t('link')}</span>
          <DropdownMenuShortcut className="tracking-normal">{t('linkDesc')}</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t('section')}</DropdownMenuLabel>
        {ITEMS.map((it) => (
          <DropdownMenuItem key={it.kind} onSelect={() => onExport(it.kind)}>
            <it.icon />
            <span className="whitespace-nowrap">{t(it.kind)}</span>
            <DropdownMenuShortcut className="tracking-normal">{t(`${it.kind}Desc`)}</DropdownMenuShortcut>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onPrint}>
          <Printer />
          <span className="whitespace-nowrap">{t('print')}</span>
          <DropdownMenuShortcut className="tracking-normal">
            {t('printDesc')} <Keys keys={shortcutKeys('print', mac)} className="ml-1.5" />
          </DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
