'use client';

import { Copyright } from '@/components/common/Copyright';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { api, type Me } from '@/lib/client/api';
import { PASSWORD_MIN } from '@/lib/auth/rules';
import styles from '../../login/login.module.css';

export function PasswordForm() {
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
        <h1>비밀번호 변경</h1>
        {me?.username && <p>아이디: {me.username}</p>}
        {me?.mustChangePassword && (
          <p className={styles.notice}>
            처음 발급된 임시 비밀번호로 로그인했습니다.
            <br />
            새 비밀번호를 정해야 스튜디오를 쓸 수 있습니다.
          </p>
        )}
        <label className={styles.label}>
          지금 비밀번호{me?.mustChangePassword ? ' (임시 비밀번호)' : ''}
          <Input className="h-10 bg-secondary text-sm" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} autoFocus />
        </label>
        <label className={styles.label}>
          새 비밀번호
          <Input className="h-10 bg-secondary text-sm" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        <label className={styles.label}>
          새 비밀번호 확인
          <Input className="h-10 bg-secondary text-sm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <ul className={styles.rules}>
          <li className={next.length >= PASSWORD_MIN ? styles.ok : ''}>{PASSWORD_MIN}자 이상</li>
          <li>지금 비밀번호 · 아이디와 다르게</li>
          <li className={confirm && !mismatch ? styles.ok : ''}>두 번 똑같이 입력</li>
        </ul>
        {mismatch && <p className={styles.err}>새 비밀번호와 확인이 다릅니다.</p>}
        {err && <p className={styles.err}>{err}</p>}
        <Button disabled={busy || !current || next.length < PASSWORD_MIN || next !== confirm}>
          {busy ? '바꾸는 중…' : '비밀번호 변경'}
        </Button>
        {me && !me.mustChangePassword && (
          <a className={styles.back} href="/">
            ← 스튜디오로 돌아가기
          </a>
        )}
      </form>
      <Copyright className="pb-0" />
    </main>
  );
}
