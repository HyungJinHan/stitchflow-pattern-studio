'use client';

import { BookOpen, ChevronLeft, Keyboard, MessageSquare, Undo2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HelpMenu } from '@/components/common/HelpMenu';
import { ProfileMenu } from '@/components/common/ProfileMenu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useIsMac } from '@/hooks/useIsMac';
import { shortcutText } from '@/lib/client/shortcuts';
import type { ExportKind } from '@/hooks/useChartExport';
import type { useProjectStore } from '@/hooks/useProjectStore';
import { api, type Me } from '@/lib/client/api';
import { cn } from '@/lib/utils';
import { DownloadMenu } from './DownloadMenu';
import styles from './Studio.module.css';

type Store = ReturnType<typeof useProjectStore>;

interface Props {
  store: Store;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSave: () => void;
  onRevert: () => void;
  exporting: boolean;
  onExport: (kind: ExportKind) => void;
  onPrint: () => void;
  onShortcuts: () => void;
  onGuide: () => void;
  onIssue: () => void;
  /** 다른 화면으로 이동 (저장 안 된 내용이 있으면 먼저 묻는다) */
  onNavigate: (href: string) => void;
  /** 저장 안 된 내용이 있으면 먼저 묻고 action 을 한다 */
  guard: (action: () => void | Promise<void>) => void;
}

const SAVE_LABEL: Record<Store['saveState'], string> = {
  idle: '',
  dirty: '저장 안 됨',
  saving: '저장 중…',
  saved: '저장됨',
  error: '저장 실패',
  offline: '연결되면 저장',
};

/**
 * 작품 화면 머리말 (Canva · Google Docs 방식)
 * 왼쪽: 작품 목록 · 제목 / 오른쪽: 저장 상태 · 되돌리기 · 저장 · 내려받기 · 도움말 · 프로필
 */
export function Header(p: Props) {
  const { store } = p;
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    api.me().then(setMe).catch(() => undefined);
  }, []);
  const { project, config, saveState, dirty } = store;
  if (!project) return null;
  const busy = saveState === 'saving';
  const mac = useIsMac();

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <Button variant="ghost" size="sm" onClick={() => p.onNavigate('/')} title="전체 작품 정리 화면으로">
          <ChevronLeft />
          <span className="max-sm:hidden">작품 목록</span>
        </Button>
        <span className={styles.vsep} />
        <span className={styles.logo} aria-hidden>
          🧶
        </span>
        <Input
          className="h-8 w-[320px] min-w-0 shrink border-transparent bg-transparent px-2 text-[15px] font-bold shadow-none hover:border-input focus-visible:bg-background dark:bg-transparent"
          value={project.title}
          maxLength={100}
          onChange={(e) => store.setTitle(e.target.value)}
          aria-label="작품 제목"
          title="눌러서 제목 바꾸기"
        />
        {config?.storage === 'file' && (
          <span className={styles.devBadge} title="Supabase 환경변수가 없어 .data/ 폴더에 저장 중">
            로컬 파일 저장
          </span>
        )}
      </div>

      <div className={styles.actions}>
        <span
          className={cn(styles.save, saveState === 'error' ? styles.saveErr : (saveState === 'offline' || saveState === 'dirty') && styles.saveWait)}
          title={store.error ?? ''}
          role="status"
        >
          {dirty && <span className={styles.dirtyDot} aria-hidden>●</span>}
          <span className="max-sm:hidden">{SAVE_LABEL[saveState]}</span>
        </span>
        <Tooltip>
          {/* 비활성 버튼은 마우스 이벤트를 받지 않아 감싼 span이 말풍선을 띄움 */}
          <TooltipTrigger asChild>
            <span className="inline-flex">
              <Button
                variant="ghost"
                size="icon"
                onClick={p.onRevert}
                disabled={!dirty || busy}
                aria-label="되돌리기 (마지막으로 저장한 상태로)"
              >
                <Undo2 />
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            되돌리기 · 마지막으로 저장한 상태로 <span className="opacity-70">({shortcutText('revert', mac)})</span>
          </TooltipContent>
        </Tooltip>
        <Button onClick={p.onSave} disabled={!dirty || busy} title={`저장 (${shortcutText('save', mac)})`}>
          저장
        </Button>
        <DownloadMenu exporting={p.exporting} onExport={p.onExport} onPrint={p.onPrint} />
        <span className={styles.vsep} />
        <HelpMenu
          items={[
            { icon: Keyboard, label: '단축키', shortcut: shortcutText('help', mac), onSelect: p.onShortcuts },
            { icon: BookOpen, label: '서술형 도안 작성법', onSelect: p.onGuide },
            { icon: MessageSquare, label: '문의 · 버그 알리기', shortcut: 'GitHub', onSelect: p.onIssue },
          ]}
        />
        <ProfileMenu
          me={me}
          theme={p.theme}
          onToggleTheme={p.onToggleTheme}
          onNavigate={p.onNavigate}
          onLogout={() =>
            p.guard(async () => {
              await api.logout();
              location.href = '/login';
            })
          }
        />
      </div>
    </header>
  );
}
