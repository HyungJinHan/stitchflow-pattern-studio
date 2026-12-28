import { useTranslations } from 'next-intl';
import { Bone } from '@/components/feedback/Bone';
import sk from '@/components/feedback/Skeleton.module.css';
import { StitchLoader } from '@/components/feedback/StitchLoader';
import styles from './Gallery.module.css';

/** 작품 목록을 불러오는 동안 — 카드 틀에 흐린 막대, 첫 카드 썸네일엔 기호 로딩 표시 */
export function GallerySkeleton({ count = 6 }: { count?: number }) {
  const t = useTranslations('gallery');
  return (
    <ul className={`${styles.grid} ${sk.fadeIn}`} aria-busy="true" aria-label={t('loading')}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className={styles.card} aria-hidden={i > 0}>
          <div className={styles.thumb}>{i === 0 ? <StitchLoader size={84} /> : <Bone w="100%" h={400} className={styles.thumbBone} />}</div>
          <div className={styles.body}>
            <Bone w={`${55 + ((i * 17) % 30)}%`} h={16} />
            <Bone w="70%" h={12} />
            <div className={styles.parts}>
              <div className={sk.row} style={{ justifyContent: 'space-between' }}>
                <Bone w="34%" h={11} />
                <Bone w="40%" h={11} />
              </div>
              <div className={sk.row} style={{ justifyContent: 'space-between' }}>
                <Bone w="26%" h={11} />
                <Bone w="44%" h={11} />
              </div>
            </div>
            <Bone w={96} h={14} />
          </div>
        </li>
      ))}
    </ul>
  );
}
