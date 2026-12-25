'use client';

import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChartCanvas } from '@/components/chart/ChartCanvas';
import { IssueDialog } from '@/components/dialogs/IssueDialog';
import { useInquiryBadge } from '@/hooks/useInquiryBadge';
import { LeaveDialog } from '@/components/dialogs/LeaveDialog';
import { PhotoDialog } from '@/components/dialogs/PhotoDialog';
import { WhatsNewDialog } from '@/components/dialogs/WhatsNewDialog';
import { UpdateToast } from '@/components/common/UpdateToast';
import { useReleaseNotice } from '@/hooks/useReleaseNotice';
import { usePanDrag } from '@/hooks/usePanDrag';
import { usePinchZoom } from '@/hooks/usePinchZoom';
import { ShortcutsDialog } from '@/components/dialogs/ShortcutsDialog';
import { useStoredState } from '@/hooks/useStoredState';
import { GuideDialog, type GuideTopic } from '@/components/dialogs/GuideDialog';
import { useConfirm } from '@/components/ui/confirm';
import { PartTabs, PartsPanel } from '@/components/editor/PartsPanel';
import { PatternEditor } from '@/components/editor/PatternEditor';
import { SymbolPalette } from '@/components/editor/SymbolPalette';
import { useChartActions } from '@/hooks/useChartActions';
import { useChartExport, type ExportKind } from '@/hooks/useChartExport';
import { useProjectStore } from '@/hooks/useProjectStore';
import { useShortcutKeys } from '@/hooks/useShortcutKeys';
import { zoomFit, zoomStep, zoomWheel } from '@/lib/client/zoom';
import { useMoveTool } from '@/hooks/useMoveTool';
import { useTextTool } from '@/hooks/useTextTool';
import { toChart } from '@/components/chart/moveDrag';
import { TextBar } from './TextBar';
import { TextInput } from './TextInput';
import { useEditHistory } from '@/hooks/useEditHistory';
import { useShowSlip } from '@/hooks/useShowSlip';
import { useTheme } from '@/hooks/useTheme';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useFitZoom } from '@/hooks/useFitZoom';
import { useLeaveGuard } from '@/hooks/useLeaveGuard';
import { usePartAnalysis } from '@/hooks/usePartAnalysis';
import { useCustomSymbols } from '@/hooks/useCustomSymbols';
import { addCustomCopies } from '@/lib/crochet/custom';
import { symbolsVersion } from '@/lib/crochet/stitches';
import { usePrint } from '@/hooks/usePrint';
import { useViewportHeight } from '@/hooks/useViewportHeight';
import { chartInfo, chartLegend, lastStitches, startLabel } from '@/lib/crochet/chartMeta';
import { setStartFrom } from '@/lib/crochet/startFrom';
import { partContext } from '@/lib/crochet/join';
import { sameStitches } from '@/lib/crochet/compact';
import { CompactDialog } from '@/components/dialogs/CompactDialog';
import { memoLines } from '@/lib/crochet/parser';
import { newPart, PRESETS, SHAPE_LABEL } from '@/lib/crochet/presets';
import type { Part, StitchId } from '@/lib/crochet/types';
import { useWatermark } from '@/lib/client/watermark';
import { ChartToolbar } from './ChartToolbar';
import { KnitBar } from './KnitBar';
import { MoveBar } from './MoveBar';
import { clampKnit, knitSummary } from '@/lib/knit';
import { estimateSize, parseGauge } from '@/lib/crochet/gauge';
import { Header } from './Header';
import { PrintSheet } from './PrintSheet';
import { PrintDialog } from '@/components/dialogs/PrintDialog';
import { ShareDialog } from '@/components/dialogs/ShareDialog';
import { StudioError } from './StudioError';
import { StudioSkeleton } from './StudioSkeleton';
import { WorkCard } from './WorkCard';
import { InfoCard } from './InfoCard';
import { TABLET_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';
import styles from './Studio.module.css';
import { LineIcon, YarnIcon } from '@/components/common/LineIcon';
import { useWakeLock } from '@/hooks/useWakeLock';

/** 작품 화면: 왼쪽 파츠 · 도안 글, 오른쪽 기호 도안 */
/** 도식 위 글자나 글자를 치는 칸인가 */
const isNote = (el: EventTarget) => el instanceof Element && !!el.closest('[data-note], textarea');

export function Studio({ projectId }: { projectId: string }) {
  const router = useRouter();
  const store = useProjectStore(projectId);
  const { theme, toggle: toggleTheme } = useTheme();
  const show = (msg: string) => toast(msg);
  const confirm = useConfirm();
  const t = useTranslations('studio');
  const tp = useTranslations('parts');
  const [tool, setTool] = useState<StitchId | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const inquiryCount = useInquiryBadge();
  const [photoOpen, setPhotoOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const news = useReleaseNotice();
  const [guide, setGuide] = useState<GuideTopic | null>(null);
  /** 도움말 › 앱 사용법 (12-21 목업 4) — 한 번 열어 보면 NEW 를 거둔다 */
  const [appGuide, setAppGuide] = useState(false);
  const [appGuideSeen, setAppGuideSeen] = useStoredState('stitchflow:appGuideSeen', false, (raw) => raw === '1', (v) => (v ? '1' : '0'));
  /** 「크게 쓰기」 — 왼쪽은 서술형 도안만, 화면 반씩 */
  const [wide, setWide] = useState(false);
  /** 휴대폰 아래 탭 (넓은 화면에서는 쓰지 않는다) */
  const [mobileTab, setMobileTab] = useState<'text' | 'chart' | 'work'>('text');
  // 세로 태블릿: 글과 도식을 위아래로 함께 본다 (탭은 «글 · 도식» · 「작품」 둘)
  const tablet = useMediaQuery(TABLET_QUERY);
  useViewportHeight();
  /** 서술형 도안 커서가 있는 단 — 도식에서 강조 */
  const [focusRound, setFocusRound] = useState<number | null>(null);
  useEscapeKey(wide, () => setWide(false));
  const leave = useLeaveGuard(store);
  const { guard } = leave;
  const watermark = useWatermark();
  const [showSlip, setShowSlip] = useShowSlip();
  const svgRef = useRef<SVGSVGElement>(null);

  const { project, setData, updatePart } = store;
  const part = project ? (project.data.parts.find((p) => p.id === project.data.activePartId) ?? project.data.parts[0]) : null;

  const parts = project?.data.parts;
  const customSymbols = useCustomSymbols();
  // 작품에 복사해 둔 내 기호를 먼저 등록한다 (목록에서 지운 기호도 그대로 그린다) — 같은 내용이면 아무 일도 안 한다
  addCustomCopies(project?.data.symbols);
  const symVersion = symbolsVersion();
  const { parsed, layout, report, roundLines, knitTextLines, usedSyms, joinTargets, compact, compactFresh } = usePartAnalysis(part, parts, symVersion);
  // 뜨는 중 모드 — 지금 단은 파츠마다 작품에 저장한다 (저장 버튼으로)
  const [knitting, setKnitting] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  // 작품 목록의 「링크」 알약으로 들어오면 (?share=1) 링크 창을 바로 연다 — 주소에서는 지워 새로 고침해도 다시 안 뜨게
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('share') !== '1') return;
    url.searchParams.delete('share');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    setShareOpen(true);
  }, []);
  const knitTotal = report?.rounds.length ?? 0;
  const knitCur = clampKnit(part?.progress, knitTotal);
  // 뜨는 중에는 화면이 저절로 꺼지지 않게 (못 쓰는 브라우저면 표시 없이 그냥 넘어감)
  const awake = useWakeLock(knitting);
  const setKnit = (on: boolean) => {
    setKnitting(on);
    if (on) {
      setTool(null);
      move.setOn(false);
      text.setOn(false);
    }
  };
  const setProgress = (n: number) => part && updatePart(part.id, { progress: Math.max(0, Math.min(n, knitTotal)) });
  const [compactOpen, setCompactOpen] = useState(false);
  const [zoom, setZoom] = useFitZoom(stageRef, layout, part ? `${part.id}:${part.shape}` : '', mobileTab);

  /** 도식 변경의 실행 취소 · 다시 실행 (Ctrl/⌘+Z · Ctrl/⌘+Shift+Z) */
  const history = useEditHistory(parts, updatePart, show, (id) => setData((d) => (d.activePartId === id ? d : { ...d, activePartId: id })));
  /** 파츠 설정 변경의 되돌리기 알림 이름 (예: 「모양 바꾸기」) */
  const settingLabel = (patch: Partial<Part>) => {
    const key = Object.keys(patch)[0];
    const what =
      key === 'foldKeep' ? t('foldKeepLabel')
      : key === 'shape' || key === 'flatDir' || key === 'join' || key === 'qty' || key === 'aroundView' || key === 'setView' ? tp(key)
      : null;
    return what ? t('settingLabel', { what }) : undefined;
  };
  const move = useMoveTool(part, parsed, layout, history.record);
  const text = useTextTool(part, history.record, show);
  /** 위치 옮기기 · 글자 넣기 · 기호 고르기는 한 번에 하나만 — 하나를 켜면 나머지는 끈다 */
  const setMoving = (on: boolean) => {
    move.setOn(on);
    if (on) {
      setTool(null);
      text.setOn(false);
    }
  };
  const setWriting = (on: boolean) => {
    text.setOn(on);
    if (on) {
      setTool(null);
      move.setOn(false);
    }
  };
  /** 누르기 시작한 곳이 도식 글자면 새 글자를 넣지 않는다 (끌어 놓은 뒤 따라오는 클릭) */
  const fromNote = useRef(false);
  const pickTool = (s: StitchId | null) => {
    setTool(s);
    if (s) {
      move.setOn(false);
      text.setOn(false);
    }
  };
  const onChartAction = useChartActions(part, history.record, show);
  const { exporting, exportChart } = useChartExport(svgRef);

  const print = usePrint();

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

  const fitZoom = () => {
    const el = stageRef.current;
    if (el && layout && el.clientWidth > 0) setZoom(zoomFit(el.clientWidth, el.clientHeight, layout.viewBox[2], layout.viewBox[3]));
  };
  useShortcutKeys({
    save: () => void save(),
    print: () => print.setOpen(true),
    undo: history.undo,
    redo: history.redo,
    revert: () => void revert(),
    help: () => setKeysOpen(true),
    zoomIn: () => setZoom((z) => zoomStep(z, 1)),
    zoomOut: () => setZoom((z) => zoomStep(z, -1)),
    zoomFit: fitZoom,
  });
  // 도식 위 Ctrl(⌘)+휠 · 트랙패드 벌리기: 브라우저 화면 확대 대신 도식만 (passive 가 아니어야 막을 수 있다)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => zoomWheel(z, e.deltaY));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [part?.id, mobileTab, setZoom]);

  // 휠 버튼 · 스페이스를 누른 채 끌어 도식 옮기기
  usePanDrag(stageRef, [part?.id, mobileTab]);
  // 폰: 두 손가락 벌리기로 화면 대신 도식만 확대
  usePinchZoom(stageRef, zoom, setZoom, [part?.id, mobileTab]);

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
    history.record(part.id, { shape: p.shape, join: p.join, ...(p.shape === 'flat' ? { flatDir: p.flatDir ?? 'turn' } : {}), text: p.text, colors: {}, moves: undefined }, t('presetLabel', { label: p.label }));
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
  // 게이지로 크기 짐작 (작품 정보 「게이지」 칸 → 게이지 칸 아래 상자 · 상태 줄)
  const gauge = parseGauge(project.data.info?.gauge);
  const size = gauge ? estimateSize(gauge, parsed, report, part) : null;

  return (
    <>
      <div className={styles.app}>
        <Header
          store={store}
          theme={theme}
          onToggleTheme={toggleTheme}
          exporting={exporting}
          onExport={onExport}
          onPrint={() => print.setOpen(true)}
          onShare={() => setShareOpen(true)}
          onIssue={() => setIssueOpen(true)}
          onWhatsNew={news.show}
          newsDot={news.unseen}
          inquiryCount={inquiryCount}
          onShortcuts={() => setKeysOpen(true)}
          onGuide={() => setGuide('top')}
          onAppGuide={() => {
            setAppGuide(true);
            setAppGuideSeen(true);
          }}
          appGuideNew={!appGuideSeen}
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
                <WorkCard project={project} onOpen={() => setPhotoOpen(true)} onShowcase={(showcase) => store.setProject((cur) => (cur ? { ...cur, showcase } : cur))} />
                <InfoCard
                  info={project.data.info}
                  onChange={(info) => setData((d) => ({ ...d, info }))}
                  gauge={gauge}
                  size={size}
                  partLabel={`${part.name} · ${SHAPE_LABEL[part.shape]}`}
                />
              </div>
            )}
            {!wide && <PartsPanel
              parts={project.data.parts}
              activeId={part.id}
              onSelect={(id) => setData((d) => ({ ...d, activePartId: id }))}
              onAdd={() => {
                // 빈 도안으로 만들어 «어떻게 시작할까요?» 카드를 보인다
                const p = { ...newPart(t('newPart', { n: project.data.parts.length + 1 })), text: '' };
                setData((d) => ({ ...d, parts: [...d.parts, p], activePartId: p.id }));
              }}
              onRemove={(id) =>
                setData((d) => {
                  const parts = d.parts.filter((p) => p.id !== id);
                  return { ...d, parts, activePartId: parts[0].id };
                })
              }
              onChange={(id, patch) => {
                // 이름은 글자마다 기록하면 번거로워 기록 밖 · 나머지 설정은 도식이 바뀌니 되돌리기에 남긴다
                if ('name' in patch) updatePart(id, patch);
                else history.record(id, patch, settingLabel(patch));
              }}
              startLabel={startLabel(parsed, part)}
              startFrom={
                part.shape === 'flat' && part.flatDir === 'round' && layout.around
                  ? { value: parsed.start.from ?? 1, max: layout.around.base, hasStart: parsed.start.type !== 'none' }
                  : null
              }
              aroundView={part.shape === 'flat' && part.flatDir === 'round' && layout.around ? { view: layout.around.view, keep: layout.around.keep } : null}
              setView={part.shape === 'flat' && parsed.rounds.some((r) => r.set) ? (part.setView ?? 'fold') : null}
              onStartFrom={(n) => {
                const next = setStartFrom(part.text, n);
                if (next !== part.text) history.record(part.id, { text: next }, t('startFromLabel', { k: n }));
              }}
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
              english={parsed.english}
              startLabel={startLabel(parsed, part)}
              notes={joinTargets.map((n) => t('legNote', { name: n }))}
              guide={guide}
              onGuide={setGuide}
              roundLines={roundLines}
              onCursorRound={setFocusRound}
              knit={knitting ? knitCur : null}
              onKnitJump={setProgress}
              wide={wide}
              onWide={setWide}
              compactCount={compactFresh ? compact.changes.length : 0}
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
              // 휴대폰 「도식」 탭 — 파츠를 바로 바꾼다
              <div className={styles.mobileParts}>
                <PartTabs parts={project.data.parts} activeId={part.id} onSelect={(id) => setData((d) => ({ ...d, activePartId: id }))} />
              </div>
            )}
            <ChartToolbar
              showSlip={showSlip}
              onShowSlip={setShowSlip}
              zoom={zoom}
              onZoom={setZoom}
              tool={tool}
              onClearTool={() => setTool(null)}
              knitting={knitting}
              awake={awake}
              canKnit={knitTotal > 0}
              onKnit={setKnit}
              moving={move.on}
              onMoving={setMoving}
              writing={text.on}
              onWriting={setWriting}
            />

            <div className={styles.canvasBody} data-knitting={knitting || undefined} data-moving={move.on || text.on || undefined}>
              <SymbolPalette tool={tool} onToolChange={pickTool} used={usedSyms} custom={customSymbols} layout={layout} />
              <div className={styles.stageBox}>
                {move.on && <MoveBar move={move} />}
                {text.on && <TextBar text={text} />}
                <div
                  className={styles.stage}
                  ref={stageRef}
                  data-writing={text.on || undefined}
                  onPointerDownCapture={text.on ? (e) => (fromNote.current = isNote(e.target)) : undefined}
                  onClick={
                    text.on
                      ? (e) => {
                          if (fromNote.current || isNote(e.target) || !svgRef.current) return;
                          const at = toChart(svgRef.current, e);
                          if (at) text.press(at);
                        }
                      : undefined
                  }
                >
                  <ChartCanvas
                    ref={svgRef}
                    layout={layout}
                    tool={knitting ? null : tool}
                    zoom={zoom}
                    onAction={(a) => (a.type === 'move' ? move.onMove(a) : onChartAction(a))}
                    move={move.tool}
                    text={text.tool}
                    showSlip={showSlip}
                    highlight={knitting ? null : focusRound}
                    interactive={!knitting}
                    knit={knitting ? knitCur : null}
                  />
                  {text.editing && <TextInput note={text.editing} svgRef={svgRef} stageRef={stageRef} onType={text.type} onFinish={text.finish} />}
                </div>
                {knitting && knitTotal > 0 && (
                  <KnitBar
                    cur={knitCur}
                    total={knitTotal}
                    number={String(report.rounds[knitCur]?.number ?? knitCur + 1)}
                    summary={knitSummary(part.text.split('\n')[(knitTextLines[knitCur] ?? 1) - 1] ?? '')}
                    count={report.rounds[knitCur]?.stitches ?? null}
                    onPrev={() => setProgress(knitCur - 1)}
                    onDone={() => setProgress(knitCur + 1)}
                    numbers={report.rounds.map((r) => r.number)}
                    onJump={setProgress}
                    stitchKey={`stitchflow:knitStitch:${projectId}:${part.id}`}
                  />
                )}
              </div>
            </div>

            <footer className={styles.bottom}>
              <span>
                <b>{part.name}</b> · {t('footer', { rounds: report.rounds.length, last: lastStitches(report) })}
                {size && <span className={styles.footSize}> · {size.main}</span>}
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
        <nav className={styles.mobileNav} aria-label={t('tabGroup')}>
          {(['text', 'chart', 'work'] as const).map((k) => (
            <button key={k} type="button" data-k={k} aria-pressed={mobileTab === k || (k === 'text' && mobileTab === 'chart' && tablet)} onClick={() => setMobileTab(k)}>
              <span aria-hidden>{k === 'text' ? <LineIcon e="✏" /> : k === 'chart' ? <YarnIcon className="size-[1.05em]" /> : <LineIcon e="📁" />}</span>
              {t(k === 'text' && tablet ? 'tabTextChart' : k === 'text' ? 'tabText' : k === 'chart' ? 'tabChart' : 'tabWork')}
            </button>
          ))}
        </nav>
      </div>

      <PrintSheet project={project} watermarkUrl={watermark.url} showSlip={showSlip} options={print.options} />
      <CompactDialog
        open={compactOpen}
        changes={compact.changes}
        keptRounds={compact.keptRounds}
        memo={compact.memo}
        onClose={() => setCompactOpen(false)}
        onApply={applyCompact}
      />
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} projectId={projectId} />
      <PrintDialog
        open={print.open}
        initial={print.options}
        partName={part.name}
        partCount={project.data.parts.length}
        hasPhoto={!!project.photoUrl}
        onClose={() => print.setOpen(false)}
        onPrint={print.printWith}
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
      <GuideDialog book="app" open={appGuide} onClose={() => setAppGuide(false)} />
      <WhatsNewDialog open={news.open} onClose={news.close} />
      <UpdateToast open={news.toast} onMore={news.show} onClose={news.dismissToast} />
      <LeaveDialog open={leave.open} busy={leave.busy} onStay={leave.stay} onDiscardAndGo={leave.discardAndGo} onSaveAndGo={leave.saveAndGo} />

    </>
  );
}
