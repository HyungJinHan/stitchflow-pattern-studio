'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ChartCanvas, type ChartAction } from '@/components/chart/ChartCanvas';
import { IssueDialog } from '@/components/dialogs/IssueDialog';
import { PhotoDialog } from '@/components/dialogs/PhotoDialog';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';
import { PartsPanel } from '@/components/editor/PartsPanel';
import { PatternEditor } from '@/components/editor/PatternEditor';
import { SymbolPalette } from '@/components/editor/SymbolPalette';
import { useProjectStore } from '@/hooks/useProjectStore';
import { useShowSlip } from '@/hooks/useShowSlip';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { addRound, cycleStitch, deleteStitch, insertStitch, replaceStitch, type EditState } from '@/lib/crochet/edit';
import { computeLayout } from '@/lib/crochet/layout';
import { parsePattern } from '@/lib/crochet/parser';
import { newPart, PRESETS, SHAPE_LABEL } from '@/lib/crochet/presets';
import { STITCHES } from '@/lib/crochet/stitches';
import type { StitchId } from '@/lib/crochet/types';
import { validatePattern } from '@/lib/crochet/validate';
import { exportPdf, exportPng, exportSvg, safeFileName } from '@/lib/client/exportChart';
import { useWatermark } from '@/lib/client/watermark';
import { Header } from './Header';
import { PrintSheet } from './PrintSheet';
import { StudioSkeleton } from './StudioSkeleton';
import styles from './Studio.module.css';

export function Studio({ projectId }: { projectId: string }) {
  const router = useRouter();
  const store = useProjectStore(projectId);
  const { theme, toggle: toggleTheme } = useTheme();
  const { toast, show } = useToast();
  const [tool, setTool] = useState<StitchId | null>(null);
  const [yarn, setYarn] = useState('#2563eb');
  const [useYarn, setUseYarn] = useState(false);
  const [zoom, setZoom] = useState(1.4);
  const [issueOpen, setIssueOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [saveMenu, setSaveMenu] = useState(false);
  const [exporting, setExporting] = useState(false);
  const watermark = useWatermark();
  const [showSlip, setShowSlip] = useShowSlip();
  const svgRef = useRef<SVGSVGElement>(null);

  const { project, setData, updatePart } = store;
  const part = project ? (project.data.parts.find((p) => p.id === project.data.activePartId) ?? project.data.parts[0]) : null;

  const parsed = useMemo(() => (part ? parsePattern(part.text) : null), [part]);
  const layout = useMemo(
    () => (part && parsed ? computeLayout(parsed, { shape: part.shape, join: part.join }) : null),
    [part, parsed],
  );
  const report = useMemo(
    () => (part && parsed ? validatePattern(parsed, { shape: part.shape, join: part.join }) : null),
    [part, parsed],
  );

  const applyEdit = useCallback(
    (fn: (s: EditState) => EditState, msg?: string) => {
      if (!part) return;
      const next = fn({ text: part.text, colors: part.colors });
      updatePart(part.id, next);
      if (msg) show(msg);
    },
    [part, updatePart, show],
  );

  const onChartAction = useCallback(
    (a: ChartAction) => {
      const color = useYarn ? yarn : undefined;
      switch (a.type) {
        case 'click':
          applyEdit((s) => cycleStitch(s, a.r, a.s, color));
          break;
        case 'drop':
          applyEdit((s) => replaceStitch(s, a.r, a.s, a.sym, color), `${a.r + 1}단 ${a.s + 1}번째 → ${STITCHES[a.sym].name}`);
          break;
        case 'insert':
          applyEdit((s) => insertStitch(s, a.r, a.after, a.sym), `${a.r + 1}단에 ${STITCHES[a.sym].name} 끼워넣기`);
          break;
        case 'delete':
          applyEdit((s) => deleteStitch(s, a.r, a.s), `${a.r + 1}단 ${a.s + 1}번째 코 삭제`);
          break;
        case 'addRound':
          applyEdit((s) => addRound(s, a.sym), `새 단 추가 (${STITCHES[a.sym].name})`);
          break;
      }
    },
    [applyEdit, useYarn, yarn],
  );

  const exportChart = async (kind: 'png' | 'pdf' | 'svg') => {
    setSaveMenu(false);
    const svg = svgRef.current;
    if (!svg || !project || !part || !report) return;
    const filename = safeFileName(`${project.title}-${part.name}`);
    const meta = {
      title: project.title,
      part: part.qty > 1 ? `${part.name} ×${part.qty}` : part.name,
      info: [
        SHAPE_LABEL[part.shape],
        part.shape === 'flat' ? '왕복뜨기' : part.join === 'spiral' ? '나선뜨기' : '빼뜨기 마무리',
        `${report.rounds.length}단`,
        `마지막 단 ${report.rounds.at(-1)?.stitches ?? 0}코`,
      ].join(' · '),
      legend:
        part.shape === 'flat'
          ? '○ 기둥 사슬 · 화살표: 뜨는 방향 (홀수 단 ←, 짝수 단 →)'
          : part.join === 'spiral'
            ? '● 단 시작 표시 · 나선뜨기 (기둥 사슬 · 빼뜨기 없음)'
            : showSlip
              ? '● 12시 이음선: 기둥 사슬(○) + 빼뜨기(●)'
              : '○ 12시 이음선: 기둥 사슬 (빼뜨기로 닫음)',
      watermark: watermark.image,
    };
    setExporting(true);
    try {
      if (kind === 'png') await exportPng(svg, meta, filename);
      else if (kind === 'pdf') await exportPdf(svg, meta, filename);
      else exportSvg(svg, filename);
      show(`${kind.toUpperCase()} 로 저장했습니다.`);
    } catch (e) {
      show(e instanceof Error ? e.message : '저장하지 못했습니다.');
    } finally {
      setExporting(false);
    }
  };

  if (store.error && !project) {
    return store.notFound ? (
      <ErrorScreen
        code="404"
        art="dropped"
        title="이 작품을 찾을 수 없어요"
        message={<p>지워졌거나 주소가 잘못된 작품이에요. 전체 작품에서 다시 골라 주세요.</p>}
      >
        <Link className="btn btn-primary" href="/">
          ← 전체 작품으로
        </Link>
      </ErrorScreen>
    ) : (
      <ErrorScreen
        code="500"
        art="tangled"
        title="작품을 불러오지 못했어요"
        message={
          <>
            <p>잠시 뒤 다시 떠 보세요. 저장된 도안은 그대로 있어요.</p>
            <p>{store.error}</p>
          </>
        }
      >
        <button type="button" className="btn btn-primary" onClick={store.retryLoad}>
          ↻ 다시 떠 보기
        </button>
        <Link className="btn" href="/">
          ← 전체 작품으로
        </Link>
      </ErrorScreen>
    );
  }
  if (!project || !part || !parsed || !layout || !report) return <StudioSkeleton />;

  const startLabel =
    parsed.start.type === 'magic' ? '매직링 시작' : parsed.start.type === 'chain' ? `기초 사슬 ${parsed.start.chains}코` : SHAPE_LABEL[part.shape];

  return (
    <>
      <div className={styles.app}>
        <Header
          store={store}
          theme={theme}
          onToggleTheme={toggleTheme}
          onPhoto={() => setPhotoOpen(true)}
          onPrint={async () => {
            await store.flush();
            window.print();
          }}
          onIssue={() => setIssueOpen(true)}
          onNavigate={async (href) => {
            await store.flush();
            router.push(href);
          }}
        />

        <div className={styles.workspace}>
          <aside className={styles.left}>
            <PartsPanel
              parts={project.data.parts}
              activeId={part.id}
              onSelect={(id) => setData((d) => ({ ...d, activePartId: id }))}
              onAdd={() => {
                const p = newPart(`새 파츠 ${project.data.parts.length + 1}`);
                setData((d) => ({ parts: [...d.parts, p], activePartId: p.id }));
              }}
              onRemove={(id) =>
                setData((d) => {
                  const parts = d.parts.filter((p) => p.id !== id);
                  return { parts, activePartId: parts[0].id };
                })
              }
              onChange={updatePart}
              onPreset={(key) => {
                const p = PRESETS[key];
                if (part.text.trim() && !confirm(`현재 도안을 '${p.label}' 프리셋으로 바꿀까요?`)) return;
                updatePart(part.id, { shape: p.shape, join: p.join, text: p.text, colors: {} });
              }}
            />
            <PatternEditor
              text={part.text}
              onChange={(text) => updatePart(part.id, { text })}
              report={report}
              warnings={parsed.warnings}
              startLabel={startLabel}
            />
          </aside>

          <main className={styles.right}>
            <div className={styles.toolbar}>
              <div className={styles.group}>
                <label className={styles.yarn} title="체크하면 수정한 코에 실 색상을 칠합니다">
                  <input type="checkbox" checked={useYarn} onChange={(e) => setUseYarn(e.target.checked)} />
                  실 색상
                  <input type="color" value={yarn} onChange={(e) => setYarn(e.target.value)} />
                </label>
                <button className="btn btn-sm" onClick={() => updatePart(part.id, { colors: {} })} disabled={!Object.keys(part.colors).length}>
                  색 지우기
                </button>
                <label className={styles.yarn} title="단 끝 빼뜨기(●)를 도안에 그릴지 — 저장 · 출력에도 적용">
                  <input type="checkbox" checked={showSlip} onChange={(e) => setShowSlip(e.target.checked)} />
                  빼뜨기 표시
                </label>
                <span className={styles.sep} />
                <button className="btn btn-sm" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.2).toFixed(1)))} aria-label="축소">
                  −
                </button>
                <span className={styles.zoom}>{Math.round(zoom * 100)}%</span>
                <button className="btn btn-sm" onClick={() => setZoom((z) => Math.min(4, +(z + 0.2).toFixed(1)))} aria-label="확대">
                  +
                </button>
                <div className={styles.menuWrap}>
                  <button
                    className="btn btn-sm"
                    onClick={() => setSaveMenu((m) => !m)}
                    aria-expanded={saveMenu}
                    disabled={exporting}
                  >
                    {exporting ? '저장 중…' : '도안 저장 ▾'}
                  </button>
                  {saveMenu && (
                    <div className={`${styles.menu} ${styles.saveMenu}`} onMouseLeave={() => setSaveMenu(false)}>
                      <button className={styles.saveItem} onClick={() => exportChart('png')}>
                        <b>PNG 이미지</b>
                        <small>사진처럼 보기 · 메신저로 보내기</small>
                      </button>
                      <button className={styles.saveItem} onClick={() => exportChart('pdf')}>
                        <b>PDF 문서</b>
                        <small>A4 한 장 · 인쇄용</small>
                      </button>
                      <button className={styles.saveItem} onClick={() => exportChart('svg')}>
                        <b>SVG</b>
                        <small>확대해도 깨지지 않음 · 편집 프로그램용</small>
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className={styles.help}>
                {tool ? (
                  <>
                    <b>{STITCHES[tool].name}</b> 선택됨 — 코를 누르면 교체, <b>+</b> 는 끼워넣기, 점선은 새 단{' '}
                    <button className="btn btn-sm btn-ghost" onClick={() => setTool(null)}>
                      선택 해제
                    </button>
                  </>
                ) : (
                  <>기호를 끌어다 코 위(교체)·코 사이 +(끼워넣기)·바깥 점선(새 단)에 놓기 · 클릭: 기호 순환 · 우클릭: 삭제</>
                )}
              </div>
            </div>

            <div className={styles.canvasBody}>
              <SymbolPalette tool={tool} onToolChange={setTool} />
              <div className={styles.stage}>
                <ChartCanvas ref={svgRef} layout={layout} colors={part.colors} tool={tool} zoom={zoom} onAction={onChartAction} showSlip={showSlip} />
              </div>
            </div>

            <footer className={styles.bottom}>
              <span>
                <b>{part.name}</b> · {report.rounds.length}단 · 마지막 단 {report.rounds.at(-1)?.stitches ?? 0}코
              </span>
              <span className={styles.legend}>
                <i className={styles.seamDot} /> 12시 이음선: 기둥 사슬(○){showSlip ? ' + 빼뜨기(●)' : ''}
              </span>
            </footer>
          </main>
        </div>
      </div>

      <PrintSheet project={project} watermarkUrl={watermark.url} showSlip={showSlip} />

      <IssueDialog
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        patternContext={`[${project.title}] ${part.name} (${SHAPE_LABEL[part.shape]})\n${part.text}`}
        onDone={(m) => {
          show(m);
          setIssueOpen(false);
        }}
      />
      <PhotoDialog
        open={photoOpen}
        onClose={() => setPhotoOpen(false)}
        project={project}
        onUpdated={(p) => {
          store.setProject((cur) => (cur ? { ...cur, photoUrl: p.photoUrl, thumbUrl: p.thumbUrl, updatedAt: p.updatedAt } : cur));
          show('사진을 저장했습니다.');
        }}
      />

      <div className={`${styles.toast} ${toast ? styles.toastShow : ''}`} role="status">
        {toast}
      </div>
    </>
  );
}
