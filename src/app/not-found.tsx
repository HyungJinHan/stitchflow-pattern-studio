import { Button } from '@/components/ui/button';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';
import { headers } from 'next/headers';
import { isShopHost, SHOP } from '@/lib/site';
import { ShopFrame } from './shop/ShopFrame';
import { ShopNotFoundScreen } from './shop/not-found';

export async function generateMetadata(): Promise<Metadata> {
  if (isShopHost((await headers()).get('host'))) return { title: `찾는 작품이 없어요 · ${SHOP.name}`, robots: { index: false } };
  const t = await getTranslations('errors');
  return { title: t('notFound.meta') };
}

/** 404 — 없는 주소 */
export default async function NotFound() {
  // 공방 사이트(monique.co.kr)의 없는 주소는 공방 화면 모양으로
  if (isShopHost((await headers()).get('host')))
    return (
      <ShopFrame>
        <ShopNotFoundScreen home="/" />
      </ShopFrame>
    );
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
