import { StitchLoader } from '@/components/feedback/StitchLoader';
import { getTranslations } from 'next-intl/server';

/** 화면 이동 중 (서버에서 다음 화면을 준비하는 동안) */
export default async function Loading() {
  const t = await getTranslations('common');
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
      <StitchLoader size={110} label={t('loadingDots')} />
    </div>
  );
}
