'use client';

import { MessageSquare, Plus, Sparkles } from 'lucide-react';
import { LATEST_RELEASE } from '@/lib/releases';
import { HelpMenu } from '@/components/common/HelpMenu';
import { ProfileMenu } from '@/components/common/ProfileMenu';
import { Button } from '@/components/ui/button';
import { api, type AppConfig, type Me } from '@/lib/client/api';
import styles from './Gallery.module.css';

/** 목록 화면 머리말: 앱 이름 · 저장 위치 표시 / + 새 작품 · 도움말 · 프로필 */
export function GalleryHeader({
  config,
  me,
  theme,
  onToggleTheme,
  onCreate,
  creating,
  onIssue,
  onWhatsNew,
  newsDot,
  inquiryCount,
}: {
  config: AppConfig | null;
  me: Me | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onCreate: () => void;
  creating: boolean;
  onIssue: () => void;
  onWhatsNew: () => void;
  newsDot: boolean;
  inquiryCount: number;
}) {
  return (
    <header className={styles.top}>
      <div className={styles.brand}>
        <span className={styles.logo}>🧶 뜨개노트</span>
        <span className={styles.sub}>내 도안 모음</span>
        {config?.storage === 'file' && (
          <span className={styles.devBadge} data-tip="Supabase 환경변수가 없어 .data/ 폴더에 저장 중">
            로컬 파일 저장
          </span>
        )}
      </div>
      <div className={styles.actions}>
        <Button onClick={onCreate} disabled={creating}>
          <Plus />새 작품
        </Button>
        <HelpMenu
          hint="도움말 · 새 소식 · 문의"
          items={[
            { icon: Sparkles, label: '새 소식', shortcut: `v${LATEST_RELEASE.version}`, dot: newsDot, onSelect: onWhatsNew },
            { icon: MessageSquare, label: '문의 · 버그 알리기', count: inquiryCount, countHint: '새 답변이 있어요', onSelect: onIssue },
          ]}
        />
        <ProfileMenu
          me={me}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onLogout={async () => {
            await api.logout();
            location.href = '/login';
          }}
        />
      </div>
    </header>
  );
}
