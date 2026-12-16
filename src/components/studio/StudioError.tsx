import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';
import { useTranslations } from 'next-intl';

/** 작품을 못 불러왔을 때: 없는 작품(404) · 그 밖의 오류(500) */
export function StudioError({ notFound, error, onRetry }: { notFound: boolean; error: string; onRetry: () => void }) {
  const t = useTranslations('studio');
  const te = useTranslations('errors');
  if (notFound) {
    return (
      <ErrorScreen
        code="404"
        codeLabel={te('code', { code: '404' })}
        art="dropped"
        title={t('notFoundTitle')}
        message={<p>{t('notFoundBody')}</p>}
      >
        <Button asChild>
<Link href="/">
          {t('toGallery')}
        </Link>
</Button>
      </ErrorScreen>
    );
  }
  return (
    <ErrorScreen
      code="500"
      codeLabel={te('code', { code: '500' })}
      art="tangled"
      title={t('loadFailTitle')}
      message={
        <>
          <p>{t('loadFailBody')}</p>
          <p>{error}</p>
        </>
      }
    >
      <Button type="button" onClick={onRetry}>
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
