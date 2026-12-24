import type { Metadata } from 'next';
import { getRepository } from '@/lib/server/repository';
import { SHOP } from '@/lib/site';
import { shopPhotoUrl, type ShowcaseItem } from '@/lib/showcase';
import { ShopPhoto } from './ShopPhoto';
import { ShopWorks } from './ShopWorks';
import { HeroDeco } from './ShopDeco';
import { StoryArt } from './StoryArt';
import { ShopGallery, StoryPhotos } from './ShopGallery';

// 목업 전용 (커밋하지 않음)
const MOCK = [1, 2, 3, 4, 5, 6].map((n) => ({ src: `/mock/g${n}.jpg`, alt: '공방 사진' }));
import { ShopClass, ShopMake, ShopVisit } from './ShopSections';
import { headers } from 'next/headers';
import { ShopFooter, ShopNav, shopHome } from './ShopChrome';
import styles from './shop.module.css';

/** 스위치를 바꾸면 바로 보이도록 요청마다 그린다 (작품 수가 적어 가볍다) */
export const dynamic = 'force-dynamic';

const DESCRIPTION = '가방, 담요, 인형처럼 오래 곁에 두는 것들을 코바늘로 뜨는 작은 공방이에요.';

/**
 * 검색 노출 (네이버 · 구글) — 정식 주소는 monique.co.kr 하나. 링크 미리 보기 그림은 공방에 올린 첫 작품 사진,
 * 없으면 공방 로고. 소유 확인 태그는 layout.tsx (늘 <head> 에 들어가게 고정 metadata).
 */
export async function generateMetadata(): Promise<Metadata> {
  const first = (await getRepository().listShowcase())[0];
  const image = first ? `${SHOP.url}${shopPhotoUrl(first, 'full')}` : `${SHOP.url}/brand/monic.png`;
  return {
    metadataBase: new URL(SHOP.url),
    title: `${SHOP.name} · 코바늘 손뜨개 공방`,
    description: DESCRIPTION,
    keywords: [SHOP.name, '모닉', '코바늘', '손뜨개', '뜨개 공방', '코바늘 인형', '코바늘 가방', '뜨개 소품'],
    alternates: { canonical: '/' },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
    openGraph: { title: `${SHOP.name} · 코바늘 손뜨개 공방`, description: DESCRIPTION, url: '/', siteName: SHOP.name, locale: 'ko_KR', type: 'website', images: [image] },
    twitter: { card: 'summary_large_image', title: SHOP.name, description: DESCRIPTION, images: [image] },
    icons: { icon: '/brand/monic.png' },
  };
}

const TONES = ['t1', 't2', 't3', 't4', 't5', 't6'] as const;

/** 첫 화면 · 공방 이야기의 사진 칸 — 작품 사진이 모자라면 털실 공 그림으로 채운다 */
function Tile({ item, tone, className }: { item?: ShowcaseItem; tone: string; className?: string }) {
  return (
    <div className={`${styles.ph} ${styles[tone]} ${className ?? ''}`}>
      {item ? (
        <ShopPhoto className={styles.photo} src={shopPhotoUrl(item, 'full')} alt={item.title} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.ball} src="/brand/monic.png" alt="" />
      )}
    </div>
  );
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ mock?: string }> }) {
  const mock = (await searchParams).mock;
  const works = await getRepository().listShowcase();
  // 뜨개노트 주소(stitch.monique.co.kr · 로컬)에서 볼 때는 작품 주소 앞에 /shop
  const base = shopHome((await headers()).get('host')) === '/' ? '' : '/shop';
  // 검색엔진이 «공방 이름 · 주소 · 인스타그램» 을 한 곳의 정보로 묶어 보게 하는 구조화 데이터
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: SHOP.name,
    url: SHOP.url,
    logo: `${SHOP.url}/brand/monic.png`,
    image: `${SHOP.url}/brand/monic.png`,
    description: DESCRIPTION,
    sameAs: [SHOP.instagram],
    address: { '@type': 'PostalAddress', addressCountry: 'KR', addressRegion: SHOP.address.region, addressLocality: SHOP.address.locality, streetAddress: SHOP.address.street },
  };
  return (
    <div className={styles.page} id="top">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <ShopNav />

      <header className={styles.hero}>
        <div className={styles.inner}>
          <div>
            <div className={styles.kicker}>코바늘 손뜨개 공방</div>
            <h1>
              한 코씩 떠서
              <br />
              오래 쓰는 물건을
              <br />
              만들어요
            </h1>
            <p className={styles.lead}>가방, 담요, 인형처럼 오래 곁에 두는 것들을 코바늘로 떠요. 새로 뜬 작품은 인스타그램에서 가장 먼저 보여 드려요.</p>
            <div className={styles.cta}>
              <a className={`${styles.btn} ${styles.fill}`} href="#works">
                작품 보기
              </a>
              <a className={`${styles.btn} ${styles.line}`} href={SHOP.instagram} target="_blank" rel="noreferrer">
                인스타그램 ↗
              </a>
            </div>
          </div>
          <div className={styles.collage}>
            {[0, 1, 2].map((i) => (
              <Tile key={i} item={works[i]} tone={TONES[i]} />
            ))}
            <HeroDeco />
          </div>
        </div>
      </header>

      {mock === 'a' && <ShopGallery photos={MOCK} />}
      {mock === 'c' && <ShopGallery photos={MOCK} mosaic />}

      <section className={styles.works} id="works">
        <div className={styles.inner}>
          <div className={styles.head}>
            <div>
              <div className={styles.kicker}>작품 모음</div>
              <h2>최근에 뜬 작품</h2>
            </div>
            {works.length > 0 && <p>사진을 누르면 작품을 크게 볼 수 있어요</p>}
          </div>
          {works.length > 0 ? (
            <ShopWorks works={works} base={base} />
          ) : (
            <p className={styles.empty}>
              곧 작품을 올릴게요. 새로 뜬 작품은{' '}
              <a href={SHOP.instagram} target="_blank" rel="noreferrer">
                인스타그램
              </a>
              에서 먼저 만나 보세요.
            </p>
          )}
        </div>
      </section>

      <ShopMake />
      <ShopClass />

      <section className={styles.story} id="story">
        {/* 왼쪽 그림 «실 한 타래에서 작품 하나까지» · 오른쪽 글 */}
        <div className={styles.inner}>
          {mock === 'b' ? <StoryPhotos photos={MOCK} /> : <StoryArt />}
          <div>
            <div className={styles.kicker}>공방 이야기</div>
            <h2 className={styles.storyTitle}>
              <span className={styles.dayOnly}>실 한 타래에서 시작해요</span>
              <span className={styles.nightOnly}>불을 켜고, 한 단 더</span>
            </h2>
            <p>{SHOP.name}는 코바늘로 생활 소품을 뜨는 작은 공방이에요. 실을 고르고, 도안을 정리하고, 한 단씩 떠 올리는 과정을 좋아해요.<span className={styles.nightOnly}> 하루를 마치면 스탠드를 켜고 한 단씩 더 이어 떠요.</span></p>
          </div>
        </div>
      </section>

      <ShopVisit />

      <ShopFooter />
    </div>
  );
}

