import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PasswordForm } from './PasswordForm';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('password') };
}

export default function PasswordPage() {
  return <PasswordForm />;
}
