'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client/api';
import styles from './login.module.css';

export function LoginForm() {
  const params = useSearchParams();
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <main className={styles.wrap}>
      <form
        className={styles.card}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          try {
            await api.login(password);
            const next = params.get('next');
            location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
          } catch (e2) {
            setErr(e2 instanceof Error ? e2.message : String(e2));
            setBusy(false);
          }
        }}
      >
        <h1>🧶 StitchFlow</h1>
        <p>개인용 도안 스튜디오입니다.</p>
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          placeholder="비밀번호"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {err && <p className={styles.err}>{err}</p>}
        <button className="btn btn-primary" disabled={busy || !password}>
          {busy ? '확인 중…' : '들어가기'}
        </button>
      </form>
    </main>
  );
}
