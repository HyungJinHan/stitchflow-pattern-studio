import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { shopSiteAndWorks } from '@/lib/server/shop';
import { SHOP } from '@/lib/site';
import { shopPhotoUrl } from '@/lib/showcase';
import { ShopFooter, ShopNav, shopHome } from '../ShopChrome';
import { WorksBrowser } from './WorksBrowser';
import styles from '../shop.module.css';

/** 관리 페이지에서 저장하면 바로 보이게 요청마다 그린다 */
export const dynamic = 'force-dynamic';

const TITLE = `작품 모음 · ${SHOP.name}`;
const DESCRIPTION = `${SHOP.name}에서 코바늘로 뜬 인형, 키링, 가방 같은 작품을 모두 모았어요.`;

export async function generateMetadata(): Promise<Metadata> {
  const first = (await shopSiteAndWorks()).works[0];
  const image = first ? `${SHOP.url}${shopPhotoUrl(first, 'full')}` : `${SHOP.url}/brand/monic.png`;
  return {
    metadataBase: new URL(SHOP.url),
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: '/works' },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
    openGraph: { title: TITLE, description: DESCRIPTION, url: '/works', siteName: SHOP.name, locale: 'ko_KR', type: 'website', images: [image] },
    twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [image] },
    icons: { icon: '/brand/monic.png' },
  };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** 작품 모음 (monique.co.kr/works) — 공개한 작품 모두, 카테고리로 골라 본다 */
export default async function WorksPage({ searchParams }: Props) {
  const [{ site, works }, query, head] = await Promise.all([shopSiteAndWorks(), searchParams, headers()]);
  const home = shopHome(head.get('host'));
  return (
    <div className={styles.page} id="top">
      <ShopNav home={home} />
      <main className={`${styles.works} ${styles.allWorks}`}>
        <div className={styles.inner}>
          <a className={styles.back} href={home}>
            ← 공방 첫 화면
          </a>
          <div className={styles.head}>
            <div>
              <div className={styles.kicker}>작품 모음</div>
              <h1>{SHOP.name} 작품</h1>
            </div>
            {works.length > 0 && <p>사진을 누르면 작품을 크게 볼 수 있어요</p>}
          </div>
          {works.length > 0 ? (
            <WorksBrowser works={works} kinds={site.kinds} workKinds={site.workKinds} base={home === '/' ? '' : '/shop'} kind={String(query.kind ?? '')} count={Number(query.n) || 0} />
          ) : (
            <p className={styles.empty}>곧 작품을 올릴게요.</p>
          )}
        </div>
      </main>
      <ShopFooter />
    </div>
  );
}
