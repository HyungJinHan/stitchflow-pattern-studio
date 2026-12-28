import { Bone } from '@/components/feedback/Bone';
import palette from '@/components/editor/SymbolPalette.module.css';
import sk from '@/components/feedback/Skeleton.module.css';
import { StitchLoader } from '@/components/feedback/StitchLoader';
import panel from '@/components/editor/Panel.module.css';
import styles from './Studio.module.css';
import { useTranslations } from 'next-intl';

// 서술형 도안 줄 길이 (실제 도안처럼 단마다 길이가 다르게)
const LINES = [38, 62, 54, 88, 72, 94, 80, 46];

/** 기호 칸의 묶음마다 기호 자리 수 */
const PALETTE = [2, 4, 8, 6];

/** 작품 편집 화면을 불러오는 동안 — 실제 화면과 같은 틀에 흐린 막대 · 도안 자리에는 기호 로딩 표시 */
export function StudioSkeleton() {
  const t = useTranslations('studio');
  return (
    <div className={`${styles.app} ${sk.fadeIn}`} aria-busy="true">
      <header className={styles.header}>
        <div className={styles.brand}>
          <Bone w={92} h={30} className={sk.wideOnly} />
          <Bone w={22} h={22} />
          <Bone w={160} h={22} />
        </div>
        <div className={styles.actions}>
          <Bone w={64} h={30} className={sk.wideOnly} />
          <Bone w={56} h={30} className={sk.wideOnly} />
          <Bone w={92} h={30} />
          <Bone w={72} h={30} className={sk.wideOnly} />
          <Bone w={32} h={32} round />
        </div>
      </header>

      <div className={styles.workspace} data-tab="text">
        <aside className={styles.left}>
          <div className={styles.paneWork}>
            <section className={panel.section}>
              <Bone h={38} />
              <div className={styles.work} style={{ marginTop: 10 }}>
                <Bone w={64} h={64} className="shrink-0" />
                <div className={sk.stack} style={{ flex: 1 }}>
                  <Bone w="58%" />
                  <Bone w={84} h={30} />
                </div>
              </div>
              <Bone h={68} className="mt-3" />
            </section>
            <section className={panel.section}>
              <Bone h={38} />
            </section>
          </div>
          <section className={panel.section}>
            <div className={sk.row} style={{ justifyContent: 'space-between' }}>
              <Bone w={60} h={12} />
              <Bone w={56} h={28} />
            </div>
            <div className={sk.row} style={{ marginTop: 8 }}>
              <Bone w={62} h={29} />
              <Bone w={62} h={29} />
            </div>
            <Bone h={48} className="mt-2" />
          </section>
          <section className={`${panel.section} ${sk.fill}`}>
            <div className={sk.row} style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <Bone w={76} h={12} />
              <Bone w={132} h={26} />
            </div>
            <div className={`${sk.textBox} ${sk.fill}`}>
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
            <div className={sk.row} style={{ marginTop: 10 }}>
              <Bone w={74} h={28} round />
              <Bone w={70} h={28} round />
            </div>
          </section>
        </aside>

        <main className={styles.right}>
          <div className={styles.toolbar}>
            <div className={sk.row}>
              <Bone w={86} h={28} />
              <Bone w={110} h={28} />
              <Bone w={76} h={28} round />
              <Bone w={84} h={28} round />
              <Bone w={76} h={28} round />
            </div>
          </div>
          <div className={styles.canvasBody}>
            <div className={palette.mobile}>
              <div className={palette.tabs}>
                {[62, 56, 72, 60].map((w, i) => (
                  <Bone key={i} w={w} h={26} round className="shrink-0" />
                ))}
              </div>
              <div className={palette.row}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Bone key={i} w={52} h={52} className="shrink-0" />
                ))}
              </div>
            </div>
            <div className={palette.palette}>
              <Bone h={26} className="shrink-0" />
              {PALETTE.map((n, i) => (
                <div key={i} className={palette.group}>
                  <Bone w="64%" h={14} className="my-1" />
                  <div className={palette.grid}>
                    {Array.from({ length: n }, (_, k) => (
                      <Bone key={k} h={52} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className={styles.stageBox}>
              <div className={styles.stage}>
                <StitchLoader size={120} label={t('opening')} />
              </div>
            </div>
          </div>
          <footer className={styles.bottom}>
            <Bone w={170} h={14} />
          </footer>
        </main>
      </div>

      <nav className={styles.mobileNav} aria-hidden>
        {(['text', 'chart', 'work'] as const).map((k) => (
          <span key={k} data-k={k} className={sk.tab}>
            <Bone w={22} h={22} />
            <Bone w={28} h={11} />
          </span>
        ))}
      </nav>
    </div>
  );
}
