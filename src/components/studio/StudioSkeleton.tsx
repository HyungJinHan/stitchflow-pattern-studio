import { Bone } from '@/components/feedback/Bone';
import sk from '@/components/feedback/Skeleton.module.css';
import { StitchLoader } from '@/components/feedback/StitchLoader';
import panel from '@/components/editor/Panel.module.css';
import styles from './Studio.module.css';
import { useTranslations } from 'next-intl';

// 서술형 도안 줄 길이 (실제 도안처럼 단마다 길이가 다르게)
const LINES = [38, 62, 54, 88, 72, 94, 80, 46];

/** 작품 편집 화면을 불러오는 동안 — 실제 화면과 같은 틀에 흐린 막대 · 도안 자리에는 기호 로딩 표시 */
export function StudioSkeleton() {
  const t = useTranslations('studio');
  return (
    <div className={`${styles.app} ${sk.fadeIn}`} aria-busy="true">
      <header className={styles.header}>
        <div className={styles.brand}>
          <Bone w={92} h={30} />
          <Bone w={86} h={18} />
          <Bone w={220} h={30} />
        </div>
        <div className={styles.actions}>
          <Bone w={64} h={30} />
          <Bone w={88} h={30} />
          <Bone w={88} h={30} />
          <Bone w={96} h={30} />
        </div>
      </header>

      <div className={styles.workspace}>
        <aside className={styles.left}>
          <section className={panel.section}>
            <div className={sk.row}>
              <Bone w={60} h={12} />
            </div>
            <div className={sk.row} style={{ marginTop: 10 }}>
              <Bone w={78} h={28} />
              <Bone w={64} h={28} />
            </div>
            <div className={sk.stack} style={{ marginTop: 10 }}>
              <Bone h={30} />
              <div className={sk.row}>
                <Bone h={30} />
                <Bone h={30} />
              </div>
            </div>
          </section>
          <section className={panel.section}>
            <div className={sk.row} style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <Bone w={76} h={12} />
              <Bone w={70} h={20} round />
            </div>
            <div className={sk.textBox}>
              <div className={sk.line}>
                <Bone w="42%" h={12} />
              </div>
              {LINES.map((w, i) => (
                <div key={i} className={sk.line}>
                  <span className={sk.roundNo}>{t('roundNo', { n: i + 1 })}</span>
                  <Bone w={`${w}%`} h={12} />
                </div>
              ))}
            </div>
            <div className={sk.row} style={{ marginTop: 10, flexWrap: 'wrap' }}>
              {[84, 72, 66, 70, 76].map((w, i) => (
                <Bone key={i} w={w} h={24} round />
              ))}
            </div>
          </section>
        </aside>

        <main className={styles.right}>
          <div className={styles.toolbar}>
            <div className={sk.row}>
              <Bone w={110} h={26} />
              <Bone w={72} h={26} />
              <Bone w={96} h={26} />
            </div>
            <Bone w={180} h={12} />
          </div>
          <div className={styles.stage}>
            <StitchLoader size={120} label={t('opening')} />
          </div>
        </main>
      </div>
    </div>
  );
}
