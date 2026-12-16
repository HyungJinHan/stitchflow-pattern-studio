'use client';

import { BookOpen, ChevronLeft, Keyboard, MessageSquare, Sparkles, Undo2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HelpMenu } from '@/components/common/HelpMenu';
import { ProfileMenu } from '@/components/common/ProfileMenu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Hint } from '@/components/common/Hint';
import { useIsMac } from '@/hooks/useIsMac';
import { shortcutText } from '@/lib/client/shortcuts';
import { LATEST_RELEASE } from '@/lib/releases';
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
  onPrint: (scope: 'all' | 'part') => void;
  /** 파츠가 둘 이상일 때 지금 파츠 이름 — «지금 파츠만 인쇄» 를 보인다 */
  partName: string | null;
  onShortcuts: () => void;
  onGuide: () => void;
  onIssue: () => void;
  onWhatsNew: () => void;
  /** 수정 버전이 올라가 아직 안 본 새 소식이 있음 → 도움말에 점 */
  newsDot: boolean;
  /** 새 답변이 온 문의 수 */
  inquiryCount: number;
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
        <Hint label="전체 작품 목록으로">
          <Button variant="ghost" size="sm" onClick={() => p.onNavigate('/')} aria-label="작품 목록">
            <ChevronLeft />
            <span className="max-sm:hidden">작품 목록</span>
          </Button>
        </Hint>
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
        {/* 꺼진 버튼에도 말풍선이 뜨도록 wrap — 왜 못 누르는지 알려 준다 */}
        <Hint
          wrap
          label={dirty ? '되돌리기 · 마지막으로 저장한 상태로' : '되돌릴 변경이 없어요'}
          shortcut={dirty ? shortcutText('revert', mac) : undefined}
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={p.onRevert}
            disabled={!dirty || busy}
            aria-label="되돌리기 (마지막으로 저장한 상태로)"
          >
            <Undo2 />
          </Button>
        </Hint>
        <Hint wrap label={dirty ? '저장' : '저장할 변경이 없어요'} shortcut={dirty ? shortcutText('save', mac) : undefined}>
          <Button onClick={p.onSave} disabled={!dirty || busy}>
            저장
          </Button>
        </Hint>
        <DownloadMenu exporting={p.exporting} onExport={p.onExport} onPrint={p.onPrint} partName={p.partName} />
        <span className={styles.vsep} />
        <HelpMenu
          hint="도움말 · 단축키 · 작성법 · 새 소식 · 문의"
          items={[
            { icon: Keyboard, label: '단축키', shortcut: shortcutText('help', mac), onSelect: p.onShortcuts },
            { icon: BookOpen, label: '서술형 도안 작성법', onSelect: p.onGuide },
            { icon: Sparkles, label: '새 소식', shortcut: `v${LATEST_RELEASE.version}`, dot: p.newsDot, onSelect: p.onWhatsNew },
            { icon: MessageSquare, label: '문의 · 버그 알리기', count: p.inquiryCount, countHint: '새 답변이 있어요', onSelect: p.onIssue },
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
