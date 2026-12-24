/* eslint-disable @next/next/no-img-element */
import styles from './shop.module.css';

export interface GalleryPhoto {
  src: string;
  alt: string;
  caption?: string;
}

/** 안 A — 첫 화면 아래 «공방 풍경» 칸. PC 3 × 2, 휴대폰은 옆으로 넘겨 보기 */
export function ShopGallery({ photos }: { photos: GalleryPhoto[] }) {
  if (photos.length === 0) return null;
  return (
    <section className={styles.gallery} id="gallery">
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <div className={styles.kicker}>공방 풍경</div>
            <h2>실과 바늘이 있는 자리</h2>
          </div>
          <p>모닉손뜨개 공방과 작품이 모인 모습이에요</p>
        </div>
        <div className={styles.galleryGrid}>
          {photos.map((p) => (
            <figure key={p.src} className={styles.galleryItem}>
              <img src={p.src} alt={p.alt} loading="lazy" />
              {p.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 안 B — «공방 이야기» 왼쪽 그림 자리에 사진 묶음 */
export function StoryPhotos({ photos }: { photos: GalleryPhoto[] }) {
  return (
    <div className={styles.storyPhotos}>
      {photos.slice(0, 6).map((p) => (
        <img key={p.src} src={p.src} alt={p.alt} loading="lazy" />
      ))}
    </div>
  );
}
