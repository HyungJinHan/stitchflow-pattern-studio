import type { Metadata } from 'next';
import { BrandMark } from '@/components/common/BrandMark';
import { ShareViewer } from '@/components/share/ShareViewer';
import { getRepository } from '@/lib/server/repository';
import { isShareToken, shareView, watermarkText } from '@/lib/share';
import { SHOP } from '@/lib/site';
import styles from '@/components/share/ShareViewer.module.css';

/** 링크를 끄면 바로 막히도록 요청마다 읽는다 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: `보기 전용 도안 · ${SHOP.name}`,
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/** 보기 전용 링크 — 로그인 없이 도안을 보고 따라 뜬다 (작품 주인이 링크를 끄면 바로 막힌다) */
export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = isShareToken(token) ? await getRepository().findShare(token) : null;
  if (!found || !found.link.on) {
    return (
      <main className={styles.gone}>
        <BrandMark size={48} />
        <h1>링크가 꺼졌거나 없는 주소예요</h1>
        <p>도안을 보내 준 분께 새 링크를 부탁해 주세요.</p>
      </main>
    );
  }
  return (
    <ShareViewer
      token={token}
      title={found.title}
      data={shareView(found.data, found.link)}
      watermark={watermarkText(SHOP.name, found.link)}
      workshop={SHOP.name}
    />
  );
}
