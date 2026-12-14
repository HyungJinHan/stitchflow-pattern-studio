'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { api, type AppConfig, type Me } from '@/lib/client/api';
import styles from './Gallery.module.css';

/** 목록 화면 머리말: 앱 이름 · 저장 위치 표시 · 테마 · 계정 */
export function GalleryHeader({
  config,
  me,
  theme,
  onToggleTheme,
}: {
  config: AppConfig | null;
  me: Me | null;
  theme: string;
  onToggleTheme: () => void;
}) {
  return (
    <header className={styles.top}>
      <div className={styles.brand}>
        <span className={styles.logo}>🧶 뜨개노트</span>
        <span className={styles.sub}>내 도안 모음</span>
        {config?.storage === 'file' && (
          <span className={styles.devBadge} title="Supabase 환경변수가 없어 .data/ 폴더에 저장 중">
            로컬 파일 저장
          </span>
        )}
      </div>
      <div className={styles.actions}>
        <Button variant="outline" onClick={onToggleTheme}>
          {theme === 'dark' ? '☀️ 라이트' : '🌙 다크'}
        </Button>
        {me?.username && (
          <>
            <Button asChild variant="ghost">
<Link href="/account/password" title="비밀번호 변경">
              👤 {me.username}
            </Link>
</Button>
            <Button variant="ghost"
              onClick={async () => {
                await api.logout();
                location.href = '/login';
              }}
            >
              로그아웃
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
