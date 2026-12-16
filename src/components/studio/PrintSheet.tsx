'use client';

import { ChartCanvas } from '@/components/chart/ChartCanvas';
import { computeLayout } from '@/lib/crochet/layout';
import { partContext } from '@/lib/crochet/join';
import { isMemoLine, parsePattern } from '@/lib/crochet/parser';
import { SHAPE_LABEL } from '@/lib/crochet/presets';
import { STITCHES } from '@/lib/crochet/stitches';
import type { Project, StitchId } from '@/lib/crochet/types';
import { validatePattern } from '@/lib/crochet/validate';
import styles from './PrintSheet.module.css';

/** 인쇄 전용 종합 도안 (화면에서는 숨김, @media print 에서만 표시) */
export function PrintSheet({
  project,
  watermarkUrl,
  showSlip = true,
  onlyPartId = null,
}: {
  project: Project;
  watermarkUrl?: string | null;
  showSlip?: boolean;
  /** 이 파츠만 인쇄 (없으면 모든 파츠 · 완성 사진까지) */
  onlyPartId?: string | null;
}) {
  const only = onlyPartId ? project.data.parts.find((p) => p.id === onlyPartId) : undefined;
  const parts = only ? [only] : project.data.parts;
  const used = new Set<StitchId>(showSlip ? ['ch', 'sl'] : ['ch']);

  return (
    <div className={styles.sheet} aria-hidden>
      {watermarkUrl && (
        // 모든 쪽 가운데에 아주 연하게 (position: fixed 는 인쇄 시 쪽마다 반복된다)
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.watermark} src={watermarkUrl} alt="" />
      )}
      <header className={styles.head}>
        <div>
          <h1>{project.title}</h1>
          <p>
            {only ? `${only.name} 파츠만` : `파츠 ${parts.length}종`} · {new Date().toLocaleDateString('ko-KR')}
          </p>
        </div>
        {watermarkUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.sign} src={watermarkUrl} alt="" />
        )}
      </header>
      {project.photoUrl && !only && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.photo} src={project.photoUrl} alt="" />
      )}
      {parts.map((part) => {
        const parsed = parsePattern(part.text, partContext(project.data.parts, part.id));
        parsed.rounds.forEach((r) => r.tokens.forEach((t) => used.add(t.sym)));
        const layout = computeLayout(parsed, { shape: part.shape, join: part.join });
        const report = validatePattern(parsed, { shape: part.shape, join: part.join });
        return (
          <section key={part.id} className={styles.part}>
            <h2>
              {part.name} <small>× {part.qty}개 · {SHAPE_LABEL[part.shape]} · {part.shape === 'flat' ? '왕복뜨기' : part.join === 'joined' ? '빼뜨기로 닫기' : '나선뜨기'}</small>
            </h2>
            <div className={styles.body}>
              <div className={styles.chart}>
                <ChartCanvas layout={layout} colors={part.colors} interactive={false} zoom={1} showSlip={showSlip} />
              </div>
              <ol className={styles.text}>
                {part.text
                  .split('\n')
                  .filter((l) => l.trim())
                  .map((l, i) =>
                    isMemoLine(l) ? (
                      // 메모 줄은 도식에 기호로 안 그려지는 동작 — 주황 · 기울임으로 구분 (흑백 인쇄에서도 보이게, 문의 #70)
                      <li key={i} className={styles.memo}>
                        📝 {l.trim().replace(/^(?:#+|\/\/+)\s*/, '')}
                      </li>
                    ) : (
                      <li key={i}>{l}</li>
                    ),
                  )}
                <li className={styles.total}>합계 {report.total}코</li>
              </ol>
            </div>
          </section>
        );
      })}
      <footer className={styles.legend}>
        {[...used].map((s) => (
          <span key={s}>
            <b>{STITCHES[s].label}</b> {STITCHES[s].name}
          </span>
        ))}
        <span>※ 기둥 사슬·마무리 빼뜨기는 콧수 제외 («기둥포함» 단은 기둥을 첫 코로 셈)</span>
      </footer>
    </div>
  );
}
