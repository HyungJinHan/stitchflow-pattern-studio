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
  return (
    <section className={styles.stats} aria-label="전체 요약">
      <Stat loading={loading} unknown={unknown} label="작품" value={stats.projects} />
      <Stat loading={loading} unknown={unknown} label="완성 사진" value={stats.photos} />
      <Stat loading={loading} unknown={unknown} label="파츠 종류" value={stats.kinds} />
      <Stat loading={loading} unknown={unknown} label="전체 조각" value={stats.pieces} />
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
