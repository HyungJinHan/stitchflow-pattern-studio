'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useEffect } from 'react';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';
import { useTranslations } from 'next-intl';

/** 500 — 화면을 그리다 생긴 오류 (루트 레이아웃 안) */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations('errors');
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && 'digest' in error ? String((error as Error & { digest?: string }).digest ?? '') : '';

  return (
    <ErrorScreen
      code="500"
      codeLabel={t('code', { code: '500' })}
      referenceLabel={t('reference')}
      art="tangled"
      title={t('render.title')}
      message={
        <p>
          {t('render.body1')}
          <br />
          {t('render.body2')}
        </p>
      }
      reference={digest || undefined}
    >
      <Button type="button" onClick={() => retry()}>
        {t('retry')}
      </Button>
      <Button asChild variant="outline">
<Link href="/">
        {t('toGallery')}
      </Link>
</Button>
    </ErrorScreen>
  );
}
