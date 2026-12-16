import { useTranslations } from 'next-intl';
import { Bone } from '@/components/feedback/Bone';
import { nf } from './ProjectCard';
import styles from './Gallery.module.css';

export interface StatValues {
  projects: number;
  photos: number;
  kinds: number;
  pieces: number;
}

/** 목록 위 요약 숫자 네 칸 (불러오는 중엔 뼈대, 못 불러오면 –) */
export function GalleryStats({ stats, loading, unknown }: { stats: StatValues; loading: boolean; unknown: boolean }) {
  const t = useTranslations('gallery');
  return (
    <section className={styles.stats} aria-label={t('statsLabel')}>
      <Stat loading={loading} unknown={unknown} label={t('stats.projects')} value={stats.projects} />
      <Stat loading={loading} unknown={unknown} label={t('stats.photos')} value={stats.photos} />
      <Stat loading={loading} unknown={unknown} label={t('stats.kinds')} value={stats.kinds} />
      <Stat loading={loading} unknown={unknown} label={t('stats.pieces')} value={stats.pieces} />
    </section>
  );
}

function Stat({ label, value, loading, unknown }: { label: string; value: number; loading?: boolean; unknown?: boolean }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>{loading ? <Bone w={36} h={26} /> : unknown ? '–' : nf.format(value)}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}
