'use client';

import { Copyright } from '@/components/common/Copyright';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { api, type Me } from '@/lib/client/api';
import { PASSWORD_MIN } from '@/lib/auth/rules';
import styles from '../../login/login.module.css';
import { useTranslations } from 'next-intl';

export function PasswordForm() {
  const t = useTranslations('password');
  const [me, setMe] = useState<Me | null>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .me()
      .then(setMe)
      .catch(() => (location.href = '/login'));
  }, []);

  const mismatch = confirm.length > 0 && next !== confirm;

  return (
    <main className={styles.wrap}>
      <form
        className={styles.card}
        onSubmit={async (e) => {
          e.preventDefault();
          if (next !== confirm) return;
          setBusy(true);
          setErr(null);
          try {
            await api.changePassword(current, next);
            location.href = '/';
          } catch (e2) {
            setErr(e2 instanceof Error ? e2.message : String(e2));
            setBusy(false);
          }
        }}
      >
        <h1>{t('title')}</h1>
        {me?.username && <p>{t('username', { name: me.username })}</p>}
        {me?.mustChangePassword && (
          <p className={styles.notice}>
            {t('temp1')}
            <br />
            {t('temp2')}
          </p>
        )}
        <label className={styles.label}>
          {me?.mustChangePassword ? t('currentTemp') : t('current')}
          <Input className="h-10 bg-secondary text-sm" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} autoFocus />
        </label>
        <label className={styles.label}>
          {t('next')}
          <Input className="h-10 bg-secondary text-sm" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        <label className={styles.label}>
          {t('confirm')}
          <Input className="h-10 bg-secondary text-sm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <ul className={styles.rules}>
          <li className={next.length >= PASSWORD_MIN ? styles.ok : ''}>{t('ruleMin', { min: PASSWORD_MIN })}</li>
          <li>{t('ruleDiff')}</li>
          <li className={confirm && !mismatch ? styles.ok : ''}>{t('ruleTwice')}</li>
        </ul>
        {mismatch && <p className={styles.err}>{t('mismatch')}</p>}
        {err && <p className={styles.err}>{err}</p>}
        <Button disabled={busy || !current || next.length < PASSWORD_MIN || next !== confirm}>
          {busy ? t('saving') : t('submit')}
        </Button>
        {me && !me.mustChangePassword && (
          <a className={styles.back} href="/">
            {t('back')}
          </a>
        )}
      </form>
      <Copyright className="pb-0" />
    </main>
  );
}
