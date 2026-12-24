import type { ShopTexts } from '@/lib/shopSite';
import { GalleryGrid, type GalleryView } from './ShopLightbox';
import styles from './shop.module.css';

/**
 * 첫 화면 아래 공방 사진 칸 — 큰 사진 1장 + 작은 사진 (PC 두 줄). 관리 페이지에서 사진을 올렸을 때만 보인다.
 * 사진을 누르면 크게 보기.
 */
export function ShopGallery({ photos, text }: { photos: GalleryView[]; text: ShopTexts['gallery'] }) {
  if (photos.length === 0) return null;
  return (
    <section className={styles.gallery} id="gallery">
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <div className={styles.kicker}>{text.kicker}</div>
            <h2>{text.title}</h2>
          </div>
          {text.lead && <p>{text.lead}</p>}
        </div>
        <GalleryGrid photos={photos} />
      </div>
    </section>
  );
}
