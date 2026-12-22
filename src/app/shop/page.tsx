import type { Metadata } from 'next';
import { getRepository } from '@/lib/server/repository';
import { SHOP, SITE_URL } from '@/lib/site';
import { shopPhotoUrl, type ShowcaseItem } from '@/lib/showcase';
import { ShopPhoto } from './ShopPhoto';
import { ShopWorks } from './ShopWorks';
import styles from './shop.module.css';

/** 스위치를 바꾸면 바로 보이도록 요청마다 그린다 (작품 수가 적어 가볍다) */
export const dynamic = 'force-dynamic';

const DESCRIPTION = '가방, 인형, 컵받침처럼 매일 손이 가는 것들을 코바늘로 뜨는 작은 공방이에요.';

/**
 * 검색 노출 (네이버 · 구글) — 정식 주소는 monique.co.kr 하나. 링크 미리 보기 그림은 공방에 올린 첫 작품 사진,
 * 없으면 공방 로고. 소유 확인 태그는 SHOP.verification 에 값이 있을 때만 넣는다.
 */
export async function generateMetadata(): Promise<Metadata> {
  const first = (await getRepository().listShowcase())[0];
  const image = first ? `${SHOP.url}${shopPhotoUrl(first, 'full')}` : `${SHOP.url}/brand/monic.png`;
  const { google, naver } = SHOP.verification;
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
    verification: { ...(google && { google }), ...(naver && { other: { 'naver-site-verification': naver } }) },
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

export default async function ShopPage() {
  const works = await getRepository().listShowcase();
  const year = new Date().getFullYear();
  // 검색엔진이 «공방 이름 · 주소 · 인스타그램» 을 한 곳의 정보로 묶어 보게 하는 구조화 데이터
  const ld = { '@context': 'https://schema.org', '@type': 'Organization', name: SHOP.name, url: SHOP.url, logo: `${SHOP.url}/brand/monic.png`, description: DESCRIPTION, sameAs: [SHOP.instagram] };
  return (
    <div className={styles.page} id="top">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <nav className={styles.nav}>
        <div className={styles.inner}>
          <a className={styles.logo} href="#top">
            <i>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/monic.png" alt="" />
            </i>
            {SHOP.name}
          </a>
          <div className={styles.links}>
            <a href="#works">작품</a>
            <a href="#story">공방 이야기</a>
          </div>
          <a className={`${styles.btn} ${styles.line}`} href={SHOP.instagram} target="_blank" rel="noreferrer">
            인스타그램 ↗
          </a>
        </div>
      </nav>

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
            <p className={styles.lead}>가방, 인형, 컵받침처럼 매일 손이 가는 것들을 코바늘로 뜹니다. 새로 뜬 작품은 인스타그램에서 가장 먼저 보여 드려요.</p>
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
          </div>
        </div>
      </header>

      <section className={styles.works} id="works">
        <div className={styles.inner}>
          <div className={styles.head}>
            <div>
              <div className={styles.kicker}>작품 모음</div>
              <h2>최근에 뜬 작품</h2>
            </div>
            {works.length > 0 && <p>사진을 누르면 크게 볼 수 있어요</p>}
          </div>
          {works.length > 0 ? (
            <ShopWorks works={works} />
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

      <section className={styles.story} id="story">
        {/* 첫 화면 3장과 겹치지 않는 네 번째 작품 사진이 있을 때만 사진 칸을 둔다 — 없으면 글만 가운데에 */}
        <div className={`${styles.inner} ${works[3] ? '' : styles.storyText}`}>
          {works[3] && <Tile item={works[3]} tone="t5" />}
          <div>
            <div className={styles.kicker}>공방 이야기</div>
            <h2 className={styles.storyTitle}>실 한 타래에서 시작해요</h2>
            <p>{SHOP.name}는 코바늘로 생활 소품을 뜨는 작은 공방이에요. 실을 고르고, 도안을 정리하고, 한 단씩 떠 올리는 과정을 좋아해요.</p>
            <p>작품 주문이나 궁금한 점은 인스타그램 메시지로 편하게 남겨 주세요.</p>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.inner}>
          <span>
            © {year} {SHOP.name}
          </span>
          <a href={SHOP.instagram} target="_blank" rel="noreferrer">
            인스타그램 ↗
          </a>
          <a href={SHOP.instagram} target="_blank" rel="noreferrer">
            문의하기 (인스타그램 메시지)
          </a>
          <span className={styles.tool}>
            도안은{' '}
            <a href={SITE_URL} target="_blank" rel="noreferrer">
              뜨개노트
            </a>
            로 정리해요
          </span>
        </div>
      </footer>
    </div>
  );
}

