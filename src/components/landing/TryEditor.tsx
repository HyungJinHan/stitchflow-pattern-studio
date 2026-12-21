'use client';

import { Redo2, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ChartCanvas } from '@/components/chart/ChartCanvas';
import { Hint } from '@/components/common/Hint';
import { PartTabs } from '@/components/editor/PartsPanel';
import { PatternEditor } from '@/components/editor/PatternEditor';
import { SymbolPalette } from '@/components/editor/SymbolPalette';
import { ChartToolbar } from '@/components/studio/ChartToolbar';
import { Button } from '@/components/ui/button';
import { useChartActions } from '@/hooks/useChartActions';
import { useEditHistory } from '@/hooks/useEditHistory';
import { useFitZoom } from '@/hooks/useFitZoom';
import { useIsMac } from '@/hooks/useIsMac';
import { usePartAnalysis } from '@/hooks/usePartAnalysis';
import { useShowSlip } from '@/hooks/useShowSlip';
import { shortcutKeys } from '@/lib/client/shortcuts';
import { startLabel } from '@/lib/crochet/chartMeta';
import { SHAPE_LABEL } from '@/lib/crochet/presets';
import type { Part, ProjectData, StitchId } from '@/lib/crochet/types';
import { DEMO_PROJECT } from '@/lib/demo/bear';
import { TRY_MAX_CHARS, TRY_MAX_ROUNDS, TRY_STITCHES, tryLimit } from '@/lib/demo/tryLimits';
import studio from '@/components/studio/Studio.module.css';
import styles from './TryEditor.module.css';
import { LineIcon, YarnIcon } from '@/components/common/LineIcon';

const LIMIT_KEY = { chars: 'limitChars', rounds: 'limitRounds', syms: 'limitSyms' } as const;

/**
 * 소개 페이지 «직접 고쳐 보세요» 의 미니 편집기 (12-18 목업 9-③).
 * 예시 «곰돌이 인형» 을 고쳐 볼 수만 있다: 파츠 보기 · 서술형 도안 · 기초 기호 7개 · 기호 도식 · 칠하기 · 확대 · 되돌리기.
 * 저장 · 내려받기 · 인쇄 · 파츠 추가와 설정 · 프리셋 · 작성법은 없고, 서버로 아무것도 보내지 않는다(새로고침하면 처음으로).
 * 한 파츠에 15단 · 600자 · 기초 기호 7개를 넘는 바꿈은 받지 않고 안내를 한 번 띄운다. 도식에는 «뜨개노트 체험» 비침 글씨.
 */
export function TryEditor() {
  const t = useTranslations('landing');
  const th = useTranslations('header');
  const mac = useIsMac();
  const [data, setData] = useState<ProjectData>(() => structuredClone(DEMO_PROJECT.data));
  const [tool, setTool] = useState<StitchId | null>(null);
  const [yarn, setYarn] = useState('#2563eb');
  const [useYarn, setUseYarn] = useState(false);
  const [showSlip, setShowSlip] = useShowSlip();
  const [tab, setTab] = useState<'text' | 'chart'>('text');
  const [focusRound, setFocusRound] = useState<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const parts = data.parts;
  const part = parts.find((p) => p.id === data.activePartId) ?? parts[0];
  const { parsed, layout, report, roundLines } = usePartAnalysis(part, parts);
  const [zoom, setZoom] = useFitZoom(stageRef, layout, `${part.id}:${part.shape}`, tab);

  const updatePart = useCallback((id: string, patch: Partial<Part>) => setData((d) => ({ ...d, parts: d.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)) })), []);
  const select = useCallback((id: string) => setData((d) => (d.activePartId === id ? d : { ...d, activePartId: id })), []);
  const history = useEditHistory(parts, updatePart, (msg) => toast(msg), select);

  /** 한도를 넘는 글이면 안내만 띄우고 받지 않는다 (같은 안내는 하나만) */
  const allowed = (id: string, text: string) => {
    const lim = tryLimit(text, parts, id);
    if (!lim) return true;
    toast(t(`tryEditor.${LIMIT_KEY[lim]}`, { max: lim === 'chars' ? TRY_MAX_CHARS : TRY_MAX_ROUNDS }), { id: 'try-limit', description: t('invite') });
    return false;
  };
  const record = (id: string, patch: Partial<Part>, label?: string) => {
    if (patch.text !== undefined && !allowed(id, patch.text)) return false;
    history.record(id, patch, label);
    return true;
  };
  const onChartAction = useChartActions(part, record, (msg) => toast(msg), useYarn ? yarn : undefined);

  if (!parsed || !layout || !report) return null;

  return (
    <div className={styles.frame} role="region" aria-label={t('tryEditor.editorLabel')}>
      <div className={styles.bar} aria-hidden>
        <i />
        <i />
        <i />
        <span>{t('tryEditor.bar')}</span>
      </div>
      <div className={styles.top}>
        <span className={styles.label}>{t('tryEditor.label')}</span>
        <div className={styles.tabs}>
          <PartTabs parts={parts} activeId={part.id} onSelect={select} />
        </div>
        <div className={styles.history} role="group" aria-label={th('historyGroup')}>
          <Hint wrap label={history.canUndo ? th('undo') : th('undoNone')} shortcut={history.canUndo ? shortcutKeys('undo', mac) : undefined}>
            <Button variant="ghost" size="icon" onPointerDown={(e) => e.preventDefault()} onClick={history.undo} disabled={!history.canUndo} aria-label={th('undo')}>
              <Undo2 />
            </Button>
          </Hint>
          <Hint wrap label={history.canRedo ? th('redo') : th('redoNone')} shortcut={history.canRedo ? shortcutKeys('redo', mac) : undefined}>
            <Button variant="ghost" size="icon" onPointerDown={(e) => e.preventDefault()} onClick={history.redo} disabled={!history.canRedo} aria-label={th('redo')}>
              <Redo2 />
            </Button>
          </Hint>
        </div>
      </div>

      <div className={styles.body} data-tab={tab}>
        <div className={styles.left}>
          <div className={styles.summary}>
            <b>{SHAPE_LABEL[part.shape]}</b> · {startLabel(parsed, part)}
          </div>
          <PatternEditor
            mini
            text={part.text}
            onChange={(text, meta) => {
              if (allowed(part.id, text)) history.recordText(part.id, text, meta);
            }}
            onUndo={history.undo}
            onRedo={history.redo}
            report={report}
            warnings={parsed.warnings}
              english={parsed.english}
            startLabel={startLabel(parsed, part)}
            roundLines={roundLines}
            onCursorRound={setFocusRound}
            shape={part.shape}
          />
        </div>
        <div className={styles.right}>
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
          <div className={studio.canvasBody}>
            <SymbolPalette tool={tool} onToolChange={setTool} only={TRY_STITCHES} note={t('tryEditor.paletteNote')} />
            <div className={styles.stageWrap}>
              <div className={studio.stage} ref={stageRef}>
                <ChartCanvas layout={layout} colors={part.colors} tool={tool} zoom={zoom} onAction={onChartAction} showSlip={showSlip} highlight={focusRound} paint={useYarn ? yarn : null} />
              </div>
              <div className={styles.watermark} aria-hidden>
                {Array.from({ length: 48 }, (_, i) => (
                  <span key={i}>{t('tryEditor.watermark')}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 좁은 화면 — 글 · 도식을 아래 탭으로 */}
      <nav className={styles.mobileNav} aria-label={t('tryEditor.tabGroup')}>
        {(['text', 'chart'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>
            <span aria-hidden>{k === 'text' ? <LineIcon e="✏" /> : <YarnIcon className="size-[1.05em]" />}</span>
            {t(k === 'text' ? 'tryEditor.tabText' : 'tryEditor.tabChart')}
          </button>
        ))}
      </nav>
    </div>
  );
}
