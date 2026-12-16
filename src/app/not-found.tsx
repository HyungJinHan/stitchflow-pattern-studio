import { Button } from '@/components/ui/button';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('errors');
  return { title: t('notFound.meta') };
}

/** 404 — 없는 주소 */
export default async function NotFound() {
  const t = await getTranslations('errors');
  return (
    <ErrorScreen
      code="404"
      codeLabel={t('code', { code: '404' })}
      art="dropped"
      title={t('notFound.title')}
      message={
        <p>
          {t('notFound.body1')}
          <br />
          {t('notFound.body2')}
        </p>
      }
    >
      <Button asChild>
        <Link href="/">{t('toGallery')}</Link>
      </Button>
    </ErrorScreen>
  );
}
