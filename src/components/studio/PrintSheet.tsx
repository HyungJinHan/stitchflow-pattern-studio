'use client';

import { ChartCanvas } from '@/components/chart/ChartCanvas';
import { DEFAULT_PRINT, type PrintOptions } from '@/lib/client/printOptions';
import { compactLines } from '@/lib/crochet/compact';
import { computeLayout } from '@/lib/crochet/layout';
import { flatDirLabel } from '@/lib/crochet/chartMeta';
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
  options = DEFAULT_PRINT,
}: {
  project: Project;
  watermarkUrl?: string | null;
  showSlip?: boolean;
  /** 인쇄 설정 창에서 고른 범위 · 배치 · 글 · 사진 */
  options?: PrintOptions;
}) {
  const activeId = project.data.activePartId;
  const only = options.scope === 'part' ? (project.data.parts.find((p) => p.id === activeId) ?? project.data.parts[0]) : undefined;
  const parts = only ? [only] : project.data.parts;
  const used = new Set<StitchId>(showSlip ? ['ch', 'sl'] : ['ch']);

  return (
    <div className={`${styles.sheet} ${options.layout === 'stack' ? styles.stack : styles.side}`} aria-hidden>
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
      {project.photoUrl && !only && options.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.photo} src={project.photoUrl} alt="" />
      )}
      {parts.map((part) => {
        const ctx = partContext(project.data.parts, part.id);
        const parsed = parsePattern(part.text, ctx);
        parsed.rounds.forEach((r) => r.tokens.forEach((t) => used.add(t.sym)));
        const layout = computeLayout(parsed, { shape: part.shape, join: part.join, flatDir: part.flatDir });
        const report = validatePattern(parsed, { shape: part.shape, join: part.join });
        const lines = (options.text === 'compact' ? compactLines(part.text, ctx) : part.text.split('\n')).filter((l) => l.trim());
        // 글이 짧은 파츠는 제목 · 도식 · 글을 한 장에 통째로 (긴 파츠만 글이 다음 장으로 이어진다)
        const short = lines.length <= 10 && lines.join('').length <= 500;
        // 위아래 배치에서 글이 길면 두 단으로 (짧으면 한 단이 읽기 편하다)
        const twoCol = options.layout === 'stack' && (lines.length > 12 || lines.join('').length > 700);
        return (
          <section key={part.id} className={`${styles.part} ${twoCol ? styles.longText : ''} ${short ? styles.keep : ''}`}>
            <div className={styles.partHead}>
              <h2>
                {part.name}{' '}
                <small>
                  × {part.qty}개 · {SHAPE_LABEL[part.shape]} · {part.shape === 'flat' ? flatDirLabel(part) : part.join === 'joined' ? '빼뜨기로 닫기' : '나선뜨기'}
                </small>
              </h2>
              {options.layout === 'stack' && (
                // 작은 도식(코가 적은 파츠)을 쪽 너비 가득 키우지 않게 — 화면 1.4배 정도 크기까지만
                <div className={styles.chart} style={{ maxWidth: `${Math.round(layout.viewBox[2] * 0.37)}mm` }}>
                  <ChartCanvas layout={layout} colors={part.colors} interactive={false} zoom={1} showSlip={showSlip} />
                </div>
              )}
            </div>
            <div className={styles.body}>
              {options.layout === 'side' && (
                <div className={styles.chart}>
                  <ChartCanvas layout={layout} colors={part.colors} interactive={false} zoom={1} showSlip={showSlip} />
                </div>
              )}
              <ol className={`${styles.text} ${twoCol ? styles.twoCol : ''}`}>
                {lines.map((l, i) =>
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
