'use client';

import { BookOpen, ChevronLeft, Keyboard, MessageSquare, Sparkles, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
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
  /** 인쇄 설정 창 열기 */
  onPrint: () => void;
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

/**
 * 작품 화면 머리말 (Canva · Google Docs 방식)
 * 왼쪽: 작품 목록 · 제목 / 오른쪽: 저장 상태 · 되돌리기 · 저장 · 내려받기 · 도움말 · 프로필
 */
export function Header(p: Props) {
  const { store } = p;
  const t = useTranslations('header');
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
        <Hint label={t('backHint')}>
          <Button variant="ghost" size="sm" onClick={() => p.onNavigate('/')} aria-label={t('back')}>
            <ChevronLeft />
            <span className="max-sm:hidden">{t('back')}</span>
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
          aria-label={t('titleLabel')}
          data-tip={t('titleTip')}
        />
        {config?.storage === 'file' && (
          <span className={styles.devBadge} data-tip={t('localBadgeTip')}>
            {t('localBadge')}
          </span>
        )}
      </div>

      <div className={styles.actions}>
        <span
          className={cn(styles.save, saveState === 'error' ? styles.saveErr : (saveState === 'offline' || saveState === 'dirty') && styles.saveWait)}
          data-tip={store.error ?? undefined}
          role="status"
        >
          {dirty && <span className={styles.dirtyDot} aria-hidden>●</span>}
          <span className="max-sm:hidden">{t(`saveState.${saveState}`)}</span>
        </span>
        {/* 꺼진 버튼에도 말풍선이 뜨도록 wrap — 왜 못 누르는지 알려 준다 */}
        <Hint
          wrap
          label={dirty ? t('revertHint') : t('revertNone')}
          shortcut={dirty ? shortcutText('revert', mac) : undefined}
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={p.onRevert}
            disabled={!dirty || busy}
            aria-label={t('revertLabel')}
          >
            <Undo2 />
          </Button>
        </Hint>
        <Hint wrap label={dirty ? t('save') : t('saveNone')} shortcut={dirty ? shortcutText('save', mac) : undefined}>
          <Button onClick={p.onSave} disabled={!dirty || busy}>
            {t('save')}
          </Button>
        </Hint>
        <DownloadMenu exporting={p.exporting} onExport={p.onExport} onPrint={p.onPrint} />
        <span className={styles.vsep} />
        <HelpMenu
          hint={t('helpHint')}
          items={[
            { icon: Keyboard, label: t('shortcuts'), shortcut: shortcutText('help', mac), onSelect: p.onShortcuts },
            { icon: BookOpen, label: t('guide'), onSelect: p.onGuide },
            { icon: Sparkles, label: t('whatsNew'), shortcut: `v${LATEST_RELEASE.version}`, dot: p.newsDot, onSelect: p.onWhatsNew },
            { icon: MessageSquare, label: t('issue'), count: p.inquiryCount, countHint: t('issueNew'), onSelect: p.onIssue },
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
