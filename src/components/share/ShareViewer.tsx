'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Minus, Plus, X } from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';
import { LineIcon, YarnIcon } from '@/components/common/LineIcon';
import { ChartCanvas } from '@/components/chart/ChartCanvas';
import { PatternField } from '@/components/editor/PatternField';
import { KnitBar } from '@/components/studio/KnitBar';
import { Button } from '@/components/ui/button';
import { useFitZoom } from '@/hooks/useFitZoom';
import { usePanDrag } from '@/hooks/usePanDrag';
import { usePartAnalysis } from '@/hooks/usePartAnalysis';
import { usePinchZoom } from '@/hooks/usePinchZoom';
import { useWakeLock } from '@/hooks/useWakeLock';
import { readStored, writeStored } from '@/lib/client/storage';
import { zoomStep } from '@/lib/client/zoom';
import { setCustomLibrary } from '@/lib/crochet/custom';
import { lineMarks } from '@/lib/crochet/lineMarks';
import type { ProjectData, WorkInfo } from '@/lib/crochet/types';
import { clampKnit, knitLineStates, knitSummary } from '@/lib/knit';
import studio from '@/components/studio/Studio.module.css';
import styles from './ShareViewer.module.css';

interface Props {
  token: string;
  title: string;
  data: ProjectData;
  /** 워터마크 글 «공방 · 받는 사람 · 날짜» */
  watermark: string;
  workshop: string;
}

/** 워터마크 한 칸 — 비스듬한 글을 바둑판처럼 깐다 (캡처해도 남는다) */
function watermarkUrl(text: string) {
  const esc = text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='190'><text x='150' y='95' text-anchor='middle' transform='rotate(-24 150 95)' font-family='sans-serif' font-size='15' font-weight='700' fill='rgba(37,99,235,0.13)'>${esc}</text></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const INFO_KEYS = ['yarn', 'yarnAmount', 'hook', 'size', 'gauge'] as const;

/**
 * 보기 전용 링크로 연 도안 — 로그인 없이 보고, 뜨는 중 모드로 따라 뜬다.
 * 고치기 · 저장 · 내려받기 · 인쇄 · 글 복사는 없다. 몇 단까지 떴는지는 이 기기에만 기억한다.
 */
export function ShareViewer({ token, title, data, watermark, workshop }: Props) {
  const t = useTranslations('shareView');
  const tk = useTranslations('knit');
  const ti = useTranslations('info.label');
  // 작품에 함께 저장된 내 기호를 기호 표에 등록 (로그인 없이 읽는다)
  const symVersion = useMemo(() => {
    setCustomLibrary(data.symbols ?? []);
    return (data.symbols ?? []).length + 1;
  }, [data.symbols]);
  const parts = data.parts;
  const [partId, setPartId] = useState(parts[0]?.id ?? '');
  const part = parts.find((p) => p.id === partId) ?? parts[0] ?? null;
  const { parsed, layout, report, roundLines } = usePartAnalysis(part, parts, symVersion);
  const [tab, setTab] = useState<'text' | 'chart'>('chart');
  const [knitting, setKnitting] = useState(false);
  const awake = useWakeLock(knitting);

  // 진행은 이 기기에만 (링크 · 파츠마다)
  const progressKey = `stitchflow:shareProgress:${token}:${part?.id ?? ''}`;
  const [progress, setProgressRaw] = useState(0);
  useEffect(() => setProgressRaw(Number(readStored(progressKey)) || 0), [progressKey]);
  const total = report?.rounds.length ?? 0;
  const cur = clampKnit(progress, total);
  const setProgress = (n: number) => {
    const v = Math.max(0, Math.min(n, total));
    setProgressRaw(v);
    writeStored(progressKey, String(v));
  };

  const marks = useMemo(() => (part && report ? lineMarks(part.text, roundLines, report, parsed?.warnings ?? []) : []), [part, report, roundLines, parsed]);
  const knitLines = useMemo(() => (knitting ? knitLineStates(marks, cur) : marks.map(() => undefined)), [knitting, marks, cur]);

  const stageRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useFitZoom(stageRef, layout, part ? `${part.id}:${part.shape}` : '', tab);
  usePinchZoom(stageRef, zoom, setZoom, [part?.id, tab]);
  usePanDrag(stageRef, [part?.id, tab]);

  const info = data.info;
  const infoRows = info ? INFO_KEYS.filter((k) => info[k as keyof WorkInfo]?.trim()) : [];
  const bg = useMemo(() => watermarkUrl(watermark), [watermark]);

  if (!part || !layout || !report) return null;
  return (
    <div
      className={styles.app}
      data-tab={tab}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <header className={styles.header}>
        <BrandMark size={28} />
        <h1 className={styles.title}>{title}</h1>
        <span className={styles.badge}>
          <span className={styles.badgeLong}>{t('badge', { workshop })}</span>
          <span className={styles.badgeShort}>{t('badgeShort')}</span>
        </span>
      </header>

      <div className={styles.body}>
        <aside className={styles.left}>
          {infoRows.length > 0 && (
            <dl className={styles.info}>
              {infoRows.map((k) => (
                <div key={k}>
                  <dt>{ti(k)}</dt>
                  <dd>
                    {k === 'yarn' && info?.yarnColor && <i className={styles.swatch} style={{ background: info.yarnColor }} />}
                    {info?.[k]}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {parts.length > 1 && (
            <div className={styles.parts} role="tablist">
              {parts.map((p) => (
                <button key={p.id} type="button" role="tab" aria-selected={p.id === part.id} onClick={() => setPartId(p.id)}>
                  {p.name}
                  {p.qty > 1 && <span> ×{p.qty}</span>}
                </button>
              ))}
            </div>
          )}
          <div className={styles.text}>
            <PatternField
              value={part.text}
              onChange={() => {}}
              marks={marks}
              curLine={null}
              onCursor={() => {}}
              label={t('textLabel')}
              knitLines={knitLines}
              onKnitLine={
                knitting
                  ? (line) => {
                      // 범위 줄(3~5단)은 지금 단이 그 안이면 그대로, 아니면 범위 첫 단으로
                      const rs = marks[line]?.rounds ?? [];
                      if (rs.length && !rs.includes(cur)) setProgress(rs[0]);
                    }
                  : undefined
              }
            />
          </div>
        </aside>

        <main className={styles.right}>
          <div className={styles.toolbar}>
            <span className={studio.zoomGroup}>
              <Button variant="outline" size="sm" onClick={() => setZoom((z) => zoomStep(z, -1))} aria-label={t('zoomOut')}>
                <Minus />
              </Button>
              <span className={studio.zoom}>{Math.round(zoom * 100)}%</span>
              <Button variant="outline" size="sm" onClick={() => setZoom((z) => zoomStep(z, 1))} aria-label={t('zoomIn')}>
                <Plus />
              </Button>
            </span>
            {knitting ? (
              <Button size="sm" className={studio.knitOn} onClick={() => setKnitting(false)} aria-pressed>
                <YarnIcon /> {tk('pill')}
                <span className={studio.knitDiv} aria-hidden />
                {tk('exit')} <X />
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setKnitting(true)} disabled={total === 0} aria-pressed={false}>
                <YarnIcon /> {tk('start')}
              </Button>
            )}
            {knitting && awake && (
              <span className={studio.knitAwake}>
                <LineIcon e="☀" /> {tk('awake')}
              </span>
            )}
          </div>
          <div className={studio.stageBox} data-knitting={knitting || undefined}>
            <div className={studio.stage} ref={stageRef}>
              <ChartCanvas layout={layout} colors={part.colors} zoom={zoom} showSlip interactive={false} knit={knitting ? cur : null} />
            </div>
            {knitting && total > 0 && (
              <KnitBar
                cur={cur}
                total={total}
                number={String(report.rounds[cur]?.number ?? cur + 1)}
                summary={knitSummary(part.text.split('\n')[(roundLines[cur] ?? 1) - 1] ?? '')}
                count={report.rounds[cur]?.stitches ?? null}
                onPrev={() => setProgress(cur - 1)}
                onDone={() => setProgress(cur + 1)}
                numbers={report.rounds.map((r) => r.number)}
                onJump={setProgress}
                stitchKey={`stitchflow:shareStitch:${token}:${part.id}`}
              />
            )}
          </div>
        </main>
      </div>

      <nav className={styles.mobileNav} aria-label={t('tabGroup')}>
        {(['text', 'chart'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>
            <span aria-hidden>{k === 'text' ? <LineIcon e="✏" /> : <YarnIcon className="size-[1.05em]" />}</span>
            {t(k === 'text' ? 'tabText' : 'tabChart')}
          </button>
        ))}
      </nav>

      {/* 워터마크 — 화면 맨 위에 깔리고 누르기는 통과한다 */}
      <div className={styles.watermark} style={{ backgroundImage: bg }} aria-hidden />
      <p className={styles.printBlock}>{t('noPrint')}</p>
    </div>
  );
}
