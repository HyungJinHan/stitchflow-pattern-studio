'use client';

import { useConfirm } from '@/components/ui/confirm';
import { useEffect, useState } from 'react';
import { api, type Me } from '@/lib/client/api';
import type { useProjectStore } from '@/hooks/useProjectStore';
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
  const [menu, setMenu] = useState(false);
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
        <button className={`btn btn-sm ${styles.back}`} onClick={() => onNavigate('/')} title="전체 작품 정리 화면으로">
          ← 전체 작품
        </button>
        <span className={styles.logo}>🧶 뜨개노트</span>
        <input
          className={styles.title}
          value={project.title}
          maxLength={100}
          onChange={(e) => store.setTitle(e.target.value)}
          aria-label="작품 제목"
        />
        <div className={styles.menuWrap}>
          <button className="btn btn-sm" onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
            작품 {projects.length} ▾
          </button>
          {menu && (
            <div className={styles.menu} onMouseLeave={() => setMenu(false)}>
              {projects.map((p) => (
                <div key={p.id} className={`${styles.menuItem} ${p.id === project.id ? styles.menuActive : ''}`}>
                  <button
                    onClick={() => {
                      setMenu(false);
                      if (p.id !== project.id) onNavigate(`/projects/${p.id}`);
                    }}
                  >
                    {p.title}
                    <small>{new Date(p.updatedAt).toLocaleDateString('ko-KR')}</small>
                  </button>
                  <button
                    className={styles.menuDel}
                    title="삭제"
                    onClick={async () => {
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
                  </button>
                </div>
              ))}
              <button
                className={styles.menuNew}
                onClick={() => {
                  setMenu(false);
                  guard(async () => {
                    const p = await store.create();
                    onNavigate(`/projects/${p.id}`);
                  });
                }}
              >
                + 새 작품
              </button>
            </div>
          )}
        </div>
        <div className={styles.saveBox}>
          <button
            type="button"
            className={`btn btn-sm ${dirty ? 'btn-primary' : ''}`}
            onClick={onSave}
            disabled={!dirty || saveState === 'saving'}
            title="저장 (Ctrl+S · ⌘S)"
          >
            {dirty && <span className={styles.dirtyDot} aria-hidden>●</span>}
            저장
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onRevert} disabled={!dirty || saveState === 'saving'} title="마지막으로 저장한 상태로 되돌리기">
            ↺ 되돌리기
          </button>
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
        <button className="btn" onClick={onShortcuts} title="단축키 보기 (? · Shift + /)">
          ⌘ 단축키
        </button>
        <button className="btn" onClick={onToggleTheme}>
          {theme === 'dark' ? '☀️ 라이트' : '🌙 다크'}
        </button>
        <button className="btn" onClick={onPhoto}>
          📷 완성 사진
        </button>
        <button className="btn" onClick={onPrint}>
          🖨 도안 출력
        </button>
        <button className="btn btn-primary" onClick={onIssue}>
          GitHub 문의
        </button>
        {me?.username && (
          <a className="btn btn-ghost" href="/account/password" title="비밀번호 변경">
            👤 {me.username}
          </a>
        )}
        {me?.username && (
          <button
            className="btn btn-ghost"
            onClick={() =>
              guard(async () => {
                await api.logout();
                location.href = '/login';
              })
            }
          >
            로그아웃
          </button>
        )}
      </div>
    </header>
  );
}
