import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound, permanentRedirect } from 'next/navigation';
import { shopSiteAndWorks } from '@/lib/server/shop';
import { SHOP } from '@/lib/site';
import { shopPhotoUrl, workKey, workPath, workSlug, workYear, type ShowcaseItem } from '@/lib/showcase';
import { ShopFooter, ShopNav, shopHome } from '../../../ShopChrome';
import { BackToWorks } from '../../WorksBrowser';
import { ShopPhoto } from '../../../ShopPhoto';
import { ShopWorks } from '../../../ShopWorks';
import styles from '../../../shop.module.css';

/** 스위치를 끄면 바로 사라지게 요청마다 그린다 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ key: string; slug?: string[] }> };

/** 주소 앞 번호로 공방에 올린 작품을 찾는다 (작품 수가 적어 목록에서 고른다) */
async function find(key: string): Promise<{ work: ShowcaseItem; works: ShowcaseItem[] } | null> {
  const { works } = await shopSiteAndWorks();
  const work = works.find((w) => workKey(w.id) === key);
  return work ? { work, works } : null;
}

const describe = (w: ShowcaseItem) => (w.intro.trim() ? w.intro.trim().replace(/\s+/g, ' ').slice(0, 150) : `${SHOP.name}에서 코바늘로 뜬 작품이에요.`);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { key } = await params;
  const hit = await find(key);
  if (!hit) return { title: SHOP.name, robots: { index: false } };
  const { work } = hit;
  const image = `${SHOP.url}${shopPhotoUrl(work, 'full')}`;
  const title = `${work.title} · ${SHOP.name}`;
  return {
    metadataBase: new URL(SHOP.url),
    title,
    description: describe(work),
    alternates: { canonical: workPath(work) },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
    openGraph: { title, description: describe(work), url: workPath(work), siteName: SHOP.name, locale: 'ko_KR', type: 'website', images: [image] },
    twitter: { card: 'summary_large_image', title, description: describe(work), images: [image] },
    icons: { icon: '/brand/monic.png' },
  };
}

export default async function WorkPage({ params }: Params) {
  const { key, slug } = await params;
  // 들어온 주소에 맞춰 공방 첫 화면 · 작품 주소를 만든다 (뜨개노트 주소에서는 앞에 /shop)
  const home = shopHome((await headers()).get('host'));
  const base = home === '/' ? '' : '/shop';
  const hit = await find(key);
  if (!hit) notFound();
  const { work, works } = hit;
  // 이름을 고쳤거나 뒤 글이 없으면 지금 이름의 주소로 옮긴다 (예전 링크 · 검색 기록이 끊기지 않게)
  const want = workSlug(work.title);
  if (decodeURIComponent(slug?.[0] ?? '') !== want || (slug?.length ?? 0) > 1) permanentRedirect(base + workPath(work));

  const at = works.findIndex((w) => w.id === work.id);
  const prev = works[(at - 1 + works.length) % works.length];
  const next = works[(at + 1) % works.length];
  const others = works.filter((w) => w.id !== work.id).slice(0, 6);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: work.title,
    description: describe(work),
    image: `${SHOP.url}${shopPhotoUrl(work, 'full')}`,
    url: `${SHOP.url}${workPath(work)}`,
    creator: { '@type': 'Organization', name: SHOP.name, url: SHOP.url },
  };
  return (
    <div className={styles.page} id="top">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <ShopNav home={home} />
      <main className={styles.work}>
        <div className={styles.inner}>
          <BackToWorks className={styles.back} href={`${base}/works`} />
          <figure className={styles.exhibit}>
            <div className={`${styles.ph} ${styles.t1} ${styles.workPhoto}`}>
              <ShopPhoto className={styles.photo} src={shopPhotoUrl(work, 'full')} alt={work.title} />
            </div>
            {/* 전시장 작품 옆 이름표처럼 — 이름 · 만든 해 · 소개 */}
            <figcaption className={styles.label}>
              <h1>{work.title}</h1>
              <div className={styles.labelMeta}>
                코바늘 손뜨개 · {workYear(work)}
              </div>
              {work.intro.trim() && <p className={styles.workIntro}>{work.intro.trim()}</p>}
            </figcaption>
          </figure>
          {works.length > 1 && (
            <nav className={styles.step} aria-label="이전 · 다음 작품">
              <a href={base + workPath(prev)}>
                <small>← 이전 작품</small>
                {prev.title}
              </a>
              <a href={base + workPath(next)}>
                <small>다음 작품 →</small>
                {next.title}
              </a>
            </nav>
          )}
          {others.length > 0 && (
            <section className={styles.others}>
              <div className={styles.head}>
                <div>
                  <div className={styles.kicker}>작품 모음</div>
                  <h2>다른 작품</h2>
                </div>
              </div>
              <ShopWorks works={others} base={base} />
            </section>
          )}
        </div>
      </main>
      <ShopFooter />
    </div>
  );
}
