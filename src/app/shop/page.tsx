import type { Metadata } from 'next';
import { SHOP } from '@/lib/site';
import { shopPhotoUrl, type ShowcaseItem } from '@/lib/showcase';
import { ShopPhoto } from './ShopPhoto';
import { ShopWorks } from './ShopWorks';
import { HeroDeco } from './ShopDeco';
import { StoryArt } from './StoryArt';
import { ShopGallery } from './ShopGallery';
import { DayNightText, ShopClass, ShopMake, ShopVisit } from './ShopSections';
import { focusStyle, galleryPhotoUrl, resolveHero } from '@/lib/shopSite';
import { HOME_WORKS } from '@/lib/shopKinds';
import { shopSiteAndWorks } from '@/lib/server/shop';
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
  const first = (await shopSiteAndWorks()).works[0];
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

const TONES = ['t1', 't2', 't3'] as const;

/** 첫 화면의 사진 칸 — 보일 사진이 없으면 털실 공 그림으로 채운다 */
function Tile({ cell, tone }: { cell: ReturnType<typeof resolveHero<ShowcaseItem>>[number]; tone: string }) {
  const src = !cell ? null : 'work' in cell ? shopPhotoUrl(cell.work, 'full') : galleryPhotoUrl(cell.photo);
  return (
    <div className={`${styles.ph} ${styles[tone]}`}>
      {cell && src ? (
        <ShopPhoto className={styles.photo} src={src} alt={'work' in cell ? cell.work.title : `${SHOP.name} 공방 사진`} style={focusStyle(cell.focus)} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.ball} src="/brand/monic.png" alt="" />
      )}
    </div>
  );
}

export default async function ShopPage() {
  const { site, works } = await shopSiteAndWorks();
  const t = site.texts;
  const photos = site.gallery.map((p) => ({ src: galleryPhotoUrl(p.id), alt: p.caption || `${SHOP.name} 공방 사진`, caption: p.caption, focus: p.focus }));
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
            <div className={styles.kicker}>{t.hero.kicker}</div>
            <h1>
              {t.hero.title.split('\n').map((line, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {line}
                </span>
              ))}
            </h1>
            {t.hero.lead && <p className={styles.lead}>{t.hero.lead}</p>}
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
            {resolveHero(site.hero, works).map((cell, i) => (
              <Tile key={i} cell={cell} tone={TONES[i]} />
            ))}
            <HeroDeco />
          </div>
        </div>
      </header>

      <ShopGallery photos={photos} text={t.gallery} />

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
            <>
              <ShopWorks works={works.slice(0, HOME_WORKS)} base={base} />
              {works.length > HOME_WORKS && (
                <div className={styles.more}>
                  <a className={`${styles.btn} ${styles.line}`} href={`${base}/works`}>
                    작품 모두 보기 ({works.length})
                  </a>
                </div>
              )}
            </>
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

      <ShopMake text={t.make} />
      <ShopClass text={t.klass} />

      <section className={styles.story} id="story">
        {/* 왼쪽 그림 «실 한 타래에서 작품 하나까지» · 오른쪽 글 */}
        <div className={styles.inner}>
          <StoryArt />
          <div>
            <div className={styles.kicker}>공방 이야기</div>
            <h2 className={styles.storyTitle}>
              <DayNightText v={t.story.title} />
            </h2>
            <p>
              <DayNightText v={t.story.body} />
            </p>
          </div>
        </div>
      </section>

      <ShopVisit text={t.visit} />

      <ShopFooter />
    </div>
  );
}

