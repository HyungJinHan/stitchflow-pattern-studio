'use client';

import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { flushSync } from 'react-dom';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChartCanvas } from '@/components/chart/ChartCanvas';
import { IssueDialog } from '@/components/dialogs/IssueDialog';
import { useInquiryBadge } from '@/hooks/useInquiryBadge';
import { LeaveDialog } from '@/components/dialogs/LeaveDialog';
import { PhotoDialog } from '@/components/dialogs/PhotoDialog';
import { WhatsNewDialog } from '@/components/dialogs/WhatsNewDialog';
import { useReleaseNotice } from '@/hooks/useReleaseNotice';
import { ShortcutsDialog } from '@/components/dialogs/ShortcutsDialog';
import type { GuideTopic } from '@/components/dialogs/GuideDialog';
import { useConfirm } from '@/components/ui/confirm';
import { PartTabs, PartsPanel } from '@/components/editor/PartsPanel';
import { PatternEditor } from '@/components/editor/PatternEditor';
import { SymbolPalette } from '@/components/editor/SymbolPalette';
import { useChartActions } from '@/hooks/useChartActions';
import { useChartExport, type ExportKind } from '@/hooks/useChartExport';
import { useProjectStore } from '@/hooks/useProjectStore';
import { useShortcutKeys } from '@/hooks/useShortcutKeys';
import { useEditHistory } from '@/hooks/useEditHistory';
import { useShowSlip } from '@/hooks/useShowSlip';
import { useTheme } from '@/hooks/useTheme';
import { chartInfo, chartLegend, lastStitches, startLabel } from '@/lib/crochet/chartMeta';
import { joinedInto, partContext } from '@/lib/crochet/join';
import { compactChanges, sameStitches } from '@/lib/crochet/compact';
import { CompactDialog } from '@/components/dialogs/CompactDialog';
import { computeLayout } from '@/lib/crochet/layout';
import { memoLines, parsePattern } from '@/lib/crochet/parser';
import { newPart, PRESETS, SHAPE_LABEL } from '@/lib/crochet/presets';
import type { StitchId } from '@/lib/crochet/types';
import { validatePattern } from '@/lib/crochet/validate';
import { useWatermark } from '@/lib/client/watermark';
import { ChartToolbar } from './ChartToolbar';
import { Header } from './Header';
import { PrintSheet } from './PrintSheet';
import { PrintDialog } from '@/components/dialogs/PrintDialog';
import { DEFAULT_PRINT, loadPrintOptions, savePrintOptions, type PrintOptions } from '@/lib/client/printOptions';
import { StudioError } from './StudioError';
import { StudioSkeleton } from './StudioSkeleton';
import { WorkCard } from './WorkCard';
import styles from './Studio.module.css';

/** 작품 화면: 왼쪽 파츠 · 도안 글, 오른쪽 기호 도안 */
export function Studio({ projectId }: { projectId: string }) {
  const router = useRouter();
  const store = useProjectStore(projectId);
  const { theme, toggle: toggleTheme } = useTheme();
  const show = (msg: string) => toast(msg);
  const confirm = useConfirm();
  const t = useTranslations('studio');
  const [tool, setTool] = useState<StitchId | null>(null);
  const [yarn, setYarn] = useState('#2563eb');
  const [useYarn, setUseYarn] = useState(false);
  const [zoom, setZoom] = useState(1.4);
  const stageRef = useRef<HTMLDivElement>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const inquiryCount = useInquiryBadge();
  const [photoOpen, setPhotoOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const news = useReleaseNotice();
  const [guide, setGuide] = useState<GuideTopic | null>(null);
  /** «크게 쓰기» — 왼쪽은 서술형 도안만, 화면 반씩 */
  const [wide, setWide] = useState(false);
  /** 휴대폰 아래 탭 (넓은 화면에서는 쓰지 않는다) */
  const [mobileTab, setMobileTab] = useState<'text' | 'chart' | 'work'>('text');
  const ts = useTranslations('studio');
  // 휴대폰 자판이 올라오면 보이는 높이만큼 화면을 줄인다 (입력 줄 · 기호 줄이 자판 위에 남게)
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const set = () => document.documentElement.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
    set();
    vv.addEventListener('resize', set);
    return () => vv.removeEventListener('resize', set);
  }, []);
  /** 서술형 도안 커서가 있는 단 — 도식에서 강조 */
  const [focusRound, setFocusRound] = useState<number | null>(null);
  useEffect(() => {
    if (!wide) return;
    const onKey = (e: KeyboardEvent) => {
      // 열린 창(작성법 등)이 있으면 그 창이 Esc 를 받는다
      if (e.key !== 'Escape' || document.querySelector('[role="dialog"]')) return;
      setWide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wide]);
  /** 저장 안 된 채로 떠나려 할 때, 묻고 나서 할 일 */
  const [leave, setLeave] = useState<{ action: () => void | Promise<void> } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const watermark = useWatermark();
  const [showSlip, setShowSlip] = useShowSlip();
  const svgRef = useRef<SVGSVGElement>(null);

  const { project, setData, updatePart } = store;
  const part = project ? (project.data.parts.find((p) => p.id === project.data.activePartId) ?? project.data.parts[0]) : null;

  const parts = project?.data.parts;
  const parsed = useMemo(() => (part && parts ? parsePattern(part.text, partContext(parts, part.id)) : null), [part, parts]);
  /** «반복 줄여 쓰기» 미리보기 — 입력을 따라가다 잠깐 멈췄을 때 계산 (글이 길어도 타자가 밀리지 않게) */
  const deferredText = useDeferredValue(part?.text ?? '');
  const compact = useMemo(
    () => (part && parts ? compactChanges(deferredText, partContext(parts, part.id)) : { changes: [], keptRounds: [], memo: 0 }),
    // 글 · 파츠가 바뀔 때만 (part 객체 전체가 아니라)
    [deferredText, part?.id, parts],
  );
  const [compactOpen, setCompactOpen] = useState(false);
  /** 이 파트를 다리로 이어 시작하는 파트 (다리 파트에 안내를 붙인다) */
  const joinTargets = useMemo(() => (part && parts ? joinedInto(parts, part) : []), [part, parts]);
  /** 이 파트 도안에서 쓴 기호 (팔레트 맨 위) */
  const usedSyms = useMemo(() => [...new Set(parsed?.rounds.flatMap((r) => r.tokens.map((t) => t.sym)) ?? [])], [parsed]);
  const layout = useMemo(
    () => (part && parsed ? computeLayout(parsed, { shape: part.shape, join: part.join, flatDir: part.flatDir }) : null),
    [part, parsed],
  );
  const report = useMemo(
    () => (part && parsed ? validatePattern(parsed, { shape: part.shape, join: part.join }) : null),
    [part, parsed],
  );
  /** 단마다 적힌 줄 번호 — 서술형 도안 줄 옆 단 표시 */
  const roundLines = useMemo(() => parsed?.rounds.map((r) => r.line) ?? [], [parsed]);

  // 휴대폰처럼 좁은 화면: 파츠를 열거나 모양을 바꾸면 도식이 화면 너비에 맞게 배율을 고른다 (그 뒤 ± 는 그대로)
  //  «도식» 탭이 가려져 있으면(너비 0) 탭을 열 때 맞춘다
  const fitKey = part ? `${part.id}:${part.shape}` : '';
  const fitDone = useRef('');
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !layout || fitDone.current === fitKey || el.clientWidth === 0) return;
    fitDone.current = fitKey;
    if (el.clientWidth >= 640) return;
    const fit = Math.floor(((el.clientWidth - 48) / layout.viewBox[2]) * 10) / 10;
    setZoom(Math.min(1.4, Math.max(0.5, fit)));
    // 파츠 · 모양이 바뀔 때, 가려진 도식 탭을 처음 열 때만 맞춘다
  }, [fitKey, mobileTab]);

  /** 도식 변경의 실행 취소 · 다시 실행 (Ctrl/⌘+Z · Ctrl/⌘+Shift+Z) */
  const history = useEditHistory(parts, updatePart, show, (id) => setData((d) => (d.activePartId === id ? d : { ...d, activePartId: id })));
  const onChartAction = useChartActions(part, history.record, show, useYarn ? yarn : undefined);
  const { exporting, exportChart } = useChartExport(svgRef);

  /** 저장 안 된 내용이 있으면 먼저 묻고 action 을 한다 */
  const guard = (action: () => void | Promise<void>) => {
    if (store.isDirty()) setLeave({ action });
    else void action();
  };

  /** 인쇄 설정 — 마지막에 고른 배치 · 글 · 사진을 기억한다 (범위는 늘 «모든 파츠» 에서 시작) */
  const [printOpts, setPrintOpts] = useState<PrintOptions>(DEFAULT_PRINT);
  const [printOpen, setPrintOpen] = useState(false);
  useEffect(() => setPrintOpts(loadPrintOptions()), []);
  const printWith = (o: PrintOptions) => {
    savePrintOptions(o);
    flushSync(() => {
      setPrintOpts(o);
      setPrintOpen(false);
    });
    // 브라우저 메뉴로 인쇄할 때는 다시 모든 파츠
    window.addEventListener('afterprint', () => setPrintOpts((p) => ({ ...p, scope: 'all' })), { once: true });
    // 창이 닫히는 그림이 끝난 뒤에
    setTimeout(() => window.print(), 200);
  };

  /** 고른 줄만 반복으로 줄여 쓴다 — 실행 취소 기록에 한 단계로 (버튼으로 바꾼 글은 글칸의 글자 되돌리기가 모른다) */
  const applyCompact = (indexes: number[]) => {
    setCompactOpen(false);
    if (!part || !parts) return;
    const lines = part.text.split('\n');
    const pick = new Set(indexes);
    for (const c of compact.changes) if (pick.has(c.index) && lines[c.index] === c.before) lines[c.index] = c.after;
    const next = lines.join('\n');
    if (next === part.text) return;
    if (!sameStitches(part.text, next, partContext(parts, part.id))) {
      toast.error(t('compactRefused'));
      return;
    }
    history.record(part.id, { text: next }, t('compactLabel'));
    toast.success(t('compactDone', { count: indexes.length }), { action: { label: t('undo'), onClick: () => history.undo() } });
  };

  const save = async () => {
    if (!store.isDirty()) return;
    const ok = await store.save();
    if (ok) toast.success(t('saved'));
    else if (navigator.onLine) toast.error(t('saveFailed'));
    else toast.warning(t('saveLater'));
  };

  const revert = async () => {
    if (!store.isDirty()) return;
    const ok = await confirm({
      title: t('revertTitle'),
      description: t('revertDesc'),
      action: t('revertAction'),
      destructive: true,
    });
    if (!ok) return;
    store.revert();
    history.clear();
    show(t('reverted'));
  };

  useShortcutKeys({ save: () => void save(), print: () => setPrintOpen(true), undo: history.undo, redo: history.redo, revert: () => void revert(), help: () => setKeysOpen(true) });

  /** 프리셋으로 도안 시작 (빈 도안의 시작 카드) — 쓴 글이 있으면 먼저 묻는다 */
  const applyPreset = async (key: string) => {
    if (!part) return;
    const p = PRESETS[key];
    if (
      part.text.trim() &&
      !(await confirm({
        title: t('presetTitle', { label: p.label }),
        description: t('presetDesc'),
        action: t('presetAction'),
      }))
    )
      return;
    history.record(part.id, { shape: p.shape, join: p.join, ...(p.shape === 'flat' ? { flatDir: p.flatDir ?? 'turn' } : {}), text: p.text, colors: {} }, t('presetLabel', { label: p.label }));
  };

  const onExport = (kind: ExportKind) => {
    if (!project || !part || !report) return;
    exportChart(
      kind,
      {
        title: project.title,
        part: part.qty > 1 ? `${part.name} ×${part.qty}` : part.name,
        info: chartInfo(part, report),
        legend: chartLegend(part, showSlip),
        watermark: watermark.image,
        memos: memoLines(part.text),
      },
      `${project.title}-${part.name}`,
    );
  };

  if (store.error && !project) return <StudioError notFound={store.notFound} error={store.error} onRetry={store.retryLoad} />;
  if (!project || !part || !parsed || !layout || !report) return <StudioSkeleton />;

  return (
    <>
      <div className={styles.app}>
        <Header
          store={store}
          theme={theme}
          onToggleTheme={toggleTheme}
          exporting={exporting}
          onExport={onExport}
          onPrint={() => setPrintOpen(true)}
          onIssue={() => setIssueOpen(true)}
          onWhatsNew={news.show}
          newsDot={news.unseen}
          inquiryCount={inquiryCount}
          onShortcuts={() => setKeysOpen(true)}
          onGuide={() => setGuide('top')}
          onSave={() => void save()}
          onRevert={() => void revert()}
          onUndo={history.undo}
          onRedo={history.redo}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
          onNavigate={(href) => guard(() => router.push(href))}
          guard={guard}
        />

        <div className={`${styles.workspace} ${wide ? styles.wide : ''}`} data-tab={mobileTab}>
          <aside className={styles.left}>
            {!wide && (
              <div className={styles.paneWork}>
                <WorkCard project={project} onOpen={() => setPhotoOpen(true)} />
              </div>
            )}
            {!wide && <PartsPanel
              parts={project.data.parts}
              activeId={part.id}
              onSelect={(id) => setData((d) => ({ ...d, activePartId: id }))}
              onAdd={() => {
                // 빈 도안으로 만들어 «어떻게 시작할까요?» 카드를 보인다
                const p = { ...newPart(t('newPart', { n: project.data.parts.length + 1 })), text: '' };
                setData((d) => ({ parts: [...d.parts, p], activePartId: p.id }));
              }}
              onRemove={(id) =>
                setData((d) => {
                  const parts = d.parts.filter((p) => p.id !== id);
                  return { parts, activePartId: parts[0].id };
                })
              }
              onChange={updatePart}
              startLabel={startLabel(parsed, part)}
            />}
            {wide && project.data.parts.length > 1 && (
              // 크게 쓰기 화면에서도 파츠를 바로 바꾼다 (추가 · 설정은 작게 보기에서)
              <div className={styles.wideParts}>
                <PartTabs parts={project.data.parts} activeId={part.id} onSelect={(id) => setData((d) => ({ ...d, activePartId: id }))} label={t('wideParts')} />
              </div>
            )}
            <div className={styles.paneText}>
            <PatternEditor
              text={part.text}
              onChange={(text, meta) => history.recordText(part.id, text, meta)}
              onUndo={history.undo}
              onRedo={history.redo}
              report={report}
              warnings={parsed.warnings}
              startLabel={startLabel(parsed, part)}
              notes={joinTargets.map((n) => t('legNote', { name: n }))}
              guide={guide}
              onGuide={setGuide}
              roundLines={roundLines}
              onCursorRound={setFocusRound}
              wide={wide}
              onWide={setWide}
              compactCount={deferredText === part.text ? compact.changes.length : 0}
              onCompact={() => setCompactOpen(true)}
              showStart={wide}
              used={usedSyms}
              onPreset={(k) => void applyPreset(k)}
              shape={part.shape}
            />
            </div>
          </aside>

          <main className={styles.right}>
            {project.data.parts.length > 1 && (
              // 휴대폰 «도식» 탭 — 파츠를 바로 바꾼다
              <div className={styles.mobileParts}>
                <PartTabs parts={project.data.parts} activeId={part.id} onSelect={(id) => setData((d) => ({ ...d, activePartId: id }))} />
              </div>
            )}
            <ChartToolbar
              useYarn={useYarn}
              onUseYarn={setUseYarn}
              yarn={yarn}
              onYarn={setYarn}
              hasColors={Object.keys(part.colors).length > 0}
              onClearColors={() => history.record(part.id, { colors: {} })}
              showSlip={showSlip}
              onShowSlip={setShowSlip}
              zoom={zoom}
              onZoom={setZoom}
              tool={tool}
              onClearTool={() => setTool(null)}
            />

            <div className={styles.canvasBody}>
              <SymbolPalette tool={tool} onToolChange={setTool} used={usedSyms} />
              <div className={styles.stage} ref={stageRef}>
                <ChartCanvas ref={svgRef} layout={layout} colors={part.colors} tool={tool} zoom={zoom} onAction={onChartAction} showSlip={showSlip} highlight={focusRound} paint={useYarn ? yarn : null} />
              </div>
            </div>

            <footer className={styles.bottom}>
              <span>
                <b>{part.name}</b> · {t('footer', { rounds: report.rounds.length, last: lastStitches(report) })}
              </span>
              <span className={styles.legend}>
                {part.join === 'spiral' || part.shape === 'flat' ? (
                  chartLegend(part, showSlip)
                ) : (
                  <>
                    <i className={styles.seamDot} /> {showSlip ? t('seamSlip') : t('seam')}
                  </>
                )}
              </span>
            </footer>
          </main>
        </div>
        {/* 휴대폰 — 글 · 도식 · 작품을 아래 탭으로 나눠 본다 (한 화면에 다 쌓으면 도식이 맨 아래로 밀린다) */}
        <nav className={styles.mobileNav} aria-label={ts('tabGroup')}>
          {(['text', 'chart', 'work'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={mobileTab === k} onClick={() => setMobileTab(k)}>
              <span aria-hidden>{k === 'text' ? '✏️' : k === 'chart' ? '🧶' : '📁'}</span>
              {ts(k === 'text' ? 'tabText' : k === 'chart' ? 'tabChart' : 'tabWork')}
            </button>
          ))}
        </nav>
      </div>

      <PrintSheet project={project} watermarkUrl={watermark.url} showSlip={showSlip} options={printOpts} />
      <CompactDialog
        open={compactOpen}
        changes={compact.changes}
        keptRounds={compact.keptRounds}
        memo={compact.memo}
        onClose={() => setCompactOpen(false)}
        onApply={applyCompact}
      />
      <PrintDialog
        open={printOpen}
        initial={printOpts}
        partName={part.name}
        partCount={project.data.parts.length}
        hasPhoto={!!project.photoUrl}
        onClose={() => setPrintOpen(false)}
        onPrint={printWith}
      />

      <IssueDialog
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        patternContext={`[${project.title}] ${part.name} (${SHAPE_LABEL[part.shape]})\n${part.text}`}
        onDone={show}
      />
      <PhotoDialog
        open={photoOpen}
        onClose={() => setPhotoOpen(false)}
        project={project}
        onUpdated={(p) => {
          store.setProject((cur) => (cur ? { ...cur, photoUrl: p.photoUrl, thumbUrl: p.thumbUrl, updatedAt: p.updatedAt } : cur));
          toast.success(t('photoSaved'));
        }}
      />

      <ShortcutsDialog open={keysOpen} onClose={() => setKeysOpen(false)} />
      <WhatsNewDialog open={news.open} onClose={news.close} />
      <LeaveDialog
        open={!!leave}
        busy={leaving}
        onStay={() => setLeave(null)}
        onDiscardAndGo={() => {
          const action = leave?.action;
          store.revert();
          setLeave(null);
          void action?.();
        }}
        onSaveAndGo={async () => {
          const action = leave?.action;
          setLeaving(true);
          const ok = await store.save();
          setLeaving(false);
          if (!ok) {
            setLeave(null);
            toast.error(navigator.onLine ? t('leaveFailed') : t('leaveOffline'));
            return;
          }
          setLeave(null);
          void action?.();
        }}
      />

    </>
  );
}
