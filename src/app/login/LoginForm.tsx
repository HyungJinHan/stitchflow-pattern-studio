'use client';

import Link from 'next/link';
import { StitchGlyph } from '@/components/chart/StitchGlyph';
import { Copyright } from '@/components/common/Copyright';
import { StitchLoader } from '@/components/feedback/StitchLoader';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client/api';
import type { StitchId } from '@/lib/crochet/types';
import styles from './login.module.css';
import { useTranslations } from 'next-intl';

/** 배경에 흐리게 떠다니는 기호 — [기호, 가로 %, 세로 %] (목업 10-②) */
const FLOAT: [StitchId, number, number][] = [
  ['sc', 6, 12], ['inc', 18, 6], ['dec', 30, 16], ['ch', 44, 7], ['hdc', 58, 12], ['sc', 72, 5], ['inc', 86, 14], ['dc', 95, 6],
  ['ch', 4, 34], ['hdc', 16, 46], ['dec', 26, 30], ['sc', 78, 32], ['inc', 90, 40], ['ch', 96, 26],
  ['dc', 8, 62], ['sc', 22, 72], ['inc', 12, 88], ['dec', 74, 66], ['ch', 88, 78], ['hdc', 94, 92],
  ['sc', 34, 90], ['inc', 48, 95], ['dc', 62, 88], ['dec', 80, 94], ['ch', 28, 56], ['sc', 70, 50],
];

export function LoginForm() {
  const t = useTranslations('login');
  const params = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <main className={styles.wrap}>
      <ThemeToggle className={styles.themeCorner} />
      <div className={styles.float} aria-hidden>
        {FLOAT.map(([sym, x, y], i) => (
          <svg key={i} viewBox="-14 -14 28 28" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(-i * 0.9).toFixed(1)}s` }}>
            <StitchGlyph sym={sym} h={sym === 'hdc' || sym === 'dc' ? 20 : 14} spread={14} />
          </svg>
        ))}
      </div>
      <div className={styles.stack}>
        <form
          className={`${styles.card} ${styles.loginCard}`}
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
          <div className={styles.head}>
            <StitchLoader size={84} mark />
            <h1>{t('title')}</h1>
            <p>{t('lead')}</p>
          </div>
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
            {busy ? (
              <>
                <span className={styles.spin} aria-hidden />
                {t('checking')}
              </>
            ) : (
              t('submit')
            )}
          </Button>
        </form>
        <nav className={styles.ways}>
          <Link href="/">{t('about')}</Link>
          <Link href="/#try">{t('tryIt')}</Link>
        </nav>
      </div>
      <Copyright className="pb-0" />
    </main>
  );
}
