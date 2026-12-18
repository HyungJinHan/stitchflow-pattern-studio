'use client';

import { BookOpen, ChevronLeft, History, Info, Keyboard, MessageSquare, Redo2, Save, Sparkles, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { HelpMenu } from '@/components/common/HelpMenu';
import { ProfileMenu } from '@/components/common/ProfileMenu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Hint } from '@/components/common/Hint';
import { useIsMac } from '@/hooks/useIsMac';
import { shortcutKeys } from '@/lib/client/shortcuts';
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
  /** 한 단계 실행 취소 · 다시 실행 (글 · 도식 한 기록) */
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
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
  /** 체험(/try): 저장 · 되돌리기 · 문의 · 계정 메뉴를 숨기고, 왼쪽은 «🧶 뜨개노트»(소개로) */
  trial?: boolean;
}

/**
 * 작품 화면 머리말 (Canva · Google Docs 방식)
 * 왼쪽: 작품 목록 · 제목 / 오른쪽: 실행 취소 · 다시 실행 · 저장 상태 · 저장한 상태로 · 저장 · 내려받기 · 도움말 · 프로필
 * 체험: 왼쪽 «🧶 뜨개노트» · 제목 · «체험 중» / 오른쪽: 실행 취소 · 다시 실행 · 내려받기 · 도움말
 */
export function Header(p: Props) {
  const { store } = p;
  const t = useTranslations('header');
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    if (p.trial) return;
    api.me().then(setMe).catch(() => undefined);
  }, [p.trial]);
  const { project, config, saveState, dirty } = store;
  if (!project) return null;
  const busy = saveState === 'saving';
  const mac = useIsMac();

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        {p.trial ? (
          <Hint label={t('homeHint')}>
            <Button variant="ghost" size="sm" className="gap-1.5 px-2" onClick={() => p.onNavigate('/')} aria-label={t('home')}>
              <span aria-hidden className="text-[17px]">
                🧶
              </span>
              <span className="font-extrabold max-sm:hidden">{t('home')}</span>
            </Button>
          </Hint>
        ) : (
          <Hint label={t('backHint')}>
            <Button variant="ghost" size="sm" className="max-sm:has-[>svg]:px-1.5" onClick={() => p.onNavigate('/')} aria-label={t('back')}>
              <ChevronLeft />
              <span className="max-sm:hidden">{t('back')}</span>
            </Button>
          </Hint>
        )}
        <span className={styles.vsep} />
        {!p.trial && (
          <span className={styles.logo} aria-hidden>
            🧶
          </span>
        )}
        <Input
          className="h-8 w-[320px] min-w-0 shrink text-ellipsis border-transparent bg-transparent px-2 text-[15px] font-bold shadow-none hover:border-input focus-visible:bg-background dark:bg-transparent"
          value={project.title}
          maxLength={100}
          onChange={(e) => store.setTitle(e.target.value)}
          aria-label={t('titleLabel')}
          data-tip={t('titleTip')}
        />
        {p.trial ? (
          <span className={styles.trialBadge} data-tip={t('trialBadgeTip')}>
            {t('trialBadge')}
          </span>
        ) : config?.storage === 'file' && (
          <span className={styles.devBadge} data-tip={t('localBadgeTip')}>
            {t('localBadge')}
          </span>
        )}
      </div>

      <div className={styles.actions}>
        {/* 누를 때 글칸 커서를 빼앗지 않는다 (휴대폰 자판이 내려가지 않게) */}
        <div className={styles.history} role="group" aria-label={t('historyGroup')}>
          <Hint wrap label={p.canUndo ? t('undo') : t('undoNone')} shortcut={p.canUndo ? shortcutKeys('undo', mac) : undefined}>
            <Button variant="ghost" size="icon" onPointerDown={(e) => e.preventDefault()} onClick={p.onUndo} disabled={!p.canUndo} aria-label={t('undo')}>
              <Undo2 />
            </Button>
          </Hint>
          <Hint wrap label={p.canRedo ? t('redo') : t('redoNone')} shortcut={p.canRedo ? shortcutKeys('redo', mac) : undefined}>
            <Button variant="ghost" size="icon" onPointerDown={(e) => e.preventDefault()} onClick={p.onRedo} disabled={!p.canRedo} aria-label={t('redo')}>
              <Redo2 />
            </Button>
          </Hint>
        </div>
        <span className={styles.vsep} />
        {!p.trial && (
          <>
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
          shortcut={dirty ? shortcutKeys('revert', mac) : undefined}
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={p.onRevert}
            disabled={!dirty || busy}
            aria-label={t('revertLabel')}
          >
            <History />
          </Button>
        </Hint>
        <Hint wrap label={dirty ? t('save') : t('saveNone')} shortcut={dirty ? shortcutKeys('save', mac) : undefined}>
          {/* 휴대폰에서는 아이콘만 (제목 자리를 남긴다) */}
          <Button onClick={p.onSave} disabled={!dirty || busy} aria-label={t('save')} className="max-sm:size-8 max-sm:px-0 max-sm:has-[>svg]:px-0">
            <Save className="sm:hidden" />
            <span className="max-sm:hidden">{t('save')}</span>
          </Button>
        </Hint>
          </>
        )}
        <DownloadMenu exporting={p.exporting} onExport={p.onExport} onPrint={p.onPrint} />
        <span className={styles.vsep} />
        <HelpMenu
          hint={p.trial ? t('trialHelpHint') : t('helpHint')}
          items={[
            { icon: Keyboard, label: t('shortcuts'), keys: shortcutKeys('help', mac), onSelect: p.onShortcuts },
            { icon: BookOpen, label: t('guide'), onSelect: p.onGuide },
            { icon: Sparkles, label: t('whatsNew'), shortcut: `v${LATEST_RELEASE.version}`, dot: p.newsDot, onSelect: p.onWhatsNew },
            ...(p.trial
              ? []
              : [
                  { icon: MessageSquare, label: t('issue'), count: p.inquiryCount, countHint: t('issueNew'), onSelect: p.onIssue },
                  { icon: Info, label: t('about'), onSelect: () => p.onNavigate('/about') },
                ]),
          ]}
        />
        {!p.trial && <ProfileMenu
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
        />}
      </div>
    </header>
  );
}
