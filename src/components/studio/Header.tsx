'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm';
import { useEffect, useState } from 'react';
import { api, type Me } from '@/lib/client/api';
import type { useProjectStore } from '@/hooks/useProjectStore';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import styles from './Studio.module.css';

type Store = ReturnType<typeof useProjectStore>;

interface Props {
  store: Store;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onPhoto: () => void;
  onPrint: () => void;
  onIssue: () => void;
  onShortcuts: () => void;
  onSave: () => void;
  onRevert: () => void;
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

export function Header({ store, theme, onToggleTheme, onPhoto, onPrint, onIssue, onShortcuts, onSave, onRevert, onNavigate, guard }: Props) {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    api.me().then(setMe).catch(() => undefined);
  }, []);
  const { project, projects, config, saveState, dirty } = store;
  const confirm = useConfirm();
  if (!project) return null;

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <Button variant="outline" size="sm" className={styles.back} onClick={() => onNavigate('/')} title="전체 작품 정리 화면으로">
          ← 전체 작품
        </Button>
        <span className={styles.logo}>🧶 뜨개노트</span>
        <Input
          className="h-8 w-[200px] bg-secondary"
          value={project.title}
          maxLength={100}
          onChange={(e) => store.setTitle(e.target.value)}
          aria-label="작품 제목"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">작품 {projects.length} ▾</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-[min(420px,70vh)] w-72">
            {projects.map((p) => (
              <div key={p.id} className="flex items-stretch gap-0.5">
                <DropdownMenuItem
                  className={cn('min-w-0 flex-1 justify-between', p.id === project.id && 'bg-accent font-semibold')}
                  onSelect={() => {
                    if (p.id !== project.id) onNavigate(`/projects/${p.id}`);
                  }}
                >
                  <span className="truncate">{p.title}</span>
                  <small className="shrink-0 text-[11px] text-muted-foreground">
                    {new Date(p.updatedAt).toLocaleDateString('ko-KR')}
                  </small>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="px-2 text-muted-foreground focus:bg-destructive/10 focus:text-destructive"
                  title={`'${p.title}' 삭제`}
                  aria-label={`'${p.title}' 삭제`}
                  onSelect={async () => {
                    const ok = await confirm({
                      title: `'${p.title}' 작품을 삭제할까요?`,
                      description: '사진도 함께 지워지며 되돌릴 수 없습니다.',
                      action: '삭제',
                      destructive: true,
                    });
                    if (!ok) return;
                    await store.remove(p.id);
                    if (p.id === project.id) onNavigate('/');
                  }}
                >
                  ✕
                </DropdownMenuItem>
              </div>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="font-semibold text-primary"
              onSelect={() =>
                guard(async () => {
                  const p = await store.create();
                  onNavigate(`/projects/${p.id}`);
                })
              }
            >
              + 새 작품
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div className={styles.saveBox}>
          <Button
            type="button"
            variant={dirty ? 'default' : 'outline'}
            size="sm"
            onClick={onSave}
            disabled={!dirty || saveState === 'saving'}
            title="저장 (Ctrl+S · ⌘S)"
          >
            {dirty && <span className={styles.dirtyDot} aria-hidden>●</span>}
            저장
          </Button>
          <Button variant="ghost" size="sm" type="button" onClick={onRevert} disabled={!dirty || saveState === 'saving'} title="마지막으로 저장한 상태로 되돌리기">
            ↺ 되돌리기
          </Button>
          <span
            className={`${styles.save} ${saveState === 'error' ? styles.saveErr : saveState === 'offline' || saveState === 'dirty' ? styles.saveWait : ''}`}
            title={store.error ?? ''}
            role="status"
          >
            {SAVE_LABEL[saveState]}
          </span>
        </div>
        {config?.storage === 'file' && (
          <span className={styles.devBadge} title="Supabase 환경변수가 없어 .data/ 폴더에 저장 중">
            로컬 파일 저장
          </span>
        )}
      </div>
      <div className={styles.actions}>
        <Button variant="outline" onClick={onShortcuts} title="단축키 보기 (? · Shift + /)">
          ⌘ 단축키
        </Button>
        <Button variant="outline" onClick={onToggleTheme}>
          {theme === 'dark' ? '☀️ 라이트' : '🌙 다크'}
        </Button>
        <Button variant="outline" onClick={onPhoto}>
          📷 완성 사진
        </Button>
        <Button variant="outline" onClick={onPrint}>
          🖨 도안 출력
        </Button>
        <Button onClick={onIssue}>
          GitHub 문의
        </Button>
        {me?.username && (
          <Button asChild variant="ghost">
<a href="/account/password" title="비밀번호 변경">
            👤 {me.username}
          </a>
</Button>
        )}
        {me?.username && (
          <Button variant="ghost"
            onClick={() =>
              guard(async () => {
                await api.logout();
                location.href = '/login';
              })
            }
          >
            로그아웃
          </Button>
        )}
      </div>
    </header>
  );
}
