'use client';

import { BrandMark } from '@/components/common/BrandMark';
import { useTranslations } from 'next-intl';
import { Info, MessageSquare, Plus, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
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
  const t = useTranslations('gallery');
  const th = useTranslations('header');
  const router = useRouter();
  return (
    <header className={styles.top}>
      <div className={styles.brand}>
        <span className={styles.logo}>
          <BrandMark size={22} />
          {t('appName')}
        </span>
        <span className={styles.sub}>{t('appSub')}</span>
        {config?.storage === 'file' && (
          <span className={styles.devBadge} data-tip={th('localBadgeTip')}>
            {th('localBadge')}
          </span>
        )}
      </div>
      <div className={styles.actions}>
        <Button onClick={onCreate} disabled={creating}>
          <Plus />
          {t('newProject')}
        </Button>
        <HelpMenu
          hint={t('helpHint')}
          items={[
            { icon: Sparkles, label: th('whatsNew'), shortcut: `v${LATEST_RELEASE.version}`, dot: newsDot, onSelect: onWhatsNew },
            { icon: MessageSquare, label: th('issue'), count: inquiryCount, countHint: th('issueNew'), onSelect: onIssue },
            { icon: Info, label: th('about'), onSelect: () => router.push('/about') },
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
