import { Suspense } from 'react';
import { LoginForm } from './LoginForm';

export const metadata = { title: '로그인 — 뜨개노트' };

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
