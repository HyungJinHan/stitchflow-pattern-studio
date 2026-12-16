'use client';

import { Copyright } from '@/components/common/Copyright';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client/api';
import styles from './login.module.css';
import { useTranslations } from 'next-intl';

export function LoginForm() {
  const t = useTranslations('login');
  const params = useSearchParams();
  const [username, setUsername] = useState('');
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
            const res = await api.login(username, password);
            if (res.mustChangePassword) {
              location.href = '/account/password';
              return;
            }
            const next = params.get('next');
            location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
          } catch (e2) {
            setErr(e2 instanceof Error ? e2.message : String(e2));
            setBusy(false);
          }
        }}
      >
        <h1>{t('title')}</h1>
        <p>{t('lead')}</p>
        <label className={styles.label}>
          {t('username')}
          <Input className="h-10 bg-secondary text-sm"
            autoFocus
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        <label className={styles.label}>
          {t('password')}
          <Input className="h-10 bg-secondary text-sm" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {err && <p className={styles.err}>{err}</p>}
        <Button disabled={busy || !username || !password}>
          {busy ? t('checking') : t('submit')}
        </Button>
      </form>
      <Copyright className="pb-0" />
    </main>
  );
}
