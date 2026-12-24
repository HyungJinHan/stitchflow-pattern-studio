'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import { SHOP } from '@/lib/site';
import styles from './admin.module.css';

/** 공방 관리 로그인 — 뜨개노트 로그인 화면과 따로다 */
export function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/shop/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      if (res.ok) return location.reload();
      setError((await res.json().catch(() => null))?.error ?? '잠시 뒤에 다시 해 주세요.');
    } catch {
      setError('인터넷 연결을 확인하고 다시 해 주세요.');
    }
    setBusy(false);
  };

  return (
    <main className={`${styles.page} ${styles.login}`}>
      <form className={styles.loginCard} onSubmit={submit}>
        <img src="/brand/monic.png" alt="" />
        <h1>{SHOP.name} 관리</h1>
        <p>공방 사이트의 사진과 글을 고치는 곳이에요.</p>
        <div className={styles.field}>
          <label htmlFor="admin-id">아이디</label>
          <input id="admin-id" autoFocus autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className={styles.field}>
          <label htmlFor="admin-pw">비밀번호</label>
          <input id="admin-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && (
          <p className={styles.loginError} role="alert">
            {error}
          </p>
        )}
        <button type="submit" className={styles.primary} disabled={busy || !username || !password}>
          {busy ? '확인하는 중…' : '로그인'}
        </button>
        <small>관리자로 지정한 계정만 들어올 수 있어요.</small>
      </form>
      {/* 공방 주소에서는 첫 화면이 / , 로컬 · 미리 보기에서는 /shop */}
      <a className={styles.loginBack} href="/shop" onClick={(e) => location.origin === SHOP.url && (e.currentTarget.href = '/')}>
        공방 사이트로 가기
      </a>
    </main>
  );
}
