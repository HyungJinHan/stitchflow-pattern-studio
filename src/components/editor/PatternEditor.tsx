'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { GuideDialog, type GuideTopic } from '@/components/dialogs/GuideDialog';
import type { PatternReport } from '@/lib/crochet/validate';
import type { ParseWarning } from '@/lib/crochet/types';
import { usePatternView } from '@/hooks/usePatternView';
import { insertSeparator, onInsertStitch, onPatternCaret, PATTERN_TEXT_ATTR } from '@/lib/client/patternInsert';
import type { TextMeta } from '@/hooks/useEditHistory';
import { stitchWord } from '@/lib/crochet/serialize';
import { lineAt, lineMarks, nextRoundLine } from '@/lib/crochet/lineMarks';
import { lastStitches } from '@/lib/crochet/chartMeta';
import { JOIN_START_LINE } from '@/lib/crochet/presets';
import type { Shape, StitchId } from '@/lib/crochet/types';
import { useTranslations } from 'next-intl';
import { InsertPanel } from './InsertPanel';
import { AutoRoundsDialog } from './AutoRoundsDialog';
import type { AutoKind } from '@/lib/crochet/autoRounds';
import { PatternField } from './PatternField';
import { StartPicker } from './StartPicker';
import { Segmented } from '@/components/common/Segmented';
import { SymbolView } from './SymbolView';
import { knitLineStates } from '@/lib/knit';
import styles from './Panel.module.css';
import { IconText, LineIcon } from '@/components/common/LineIcon';


/** 기호가 없는 동작 · 실 바꾸기 등은 지금 줄 아래에 «#» 메모 줄로 (문의 #70) */
const MEMO_SNIPPET = '# 메모: ';

interface Props {
  text: string;
  /** 글이 바뀔 때 — 버튼으로 넣은 글은 meta.label 로 따로 되돌린다 */
  onChange: (text: string, meta?: TextMeta) => void;
  /** 입력란 안의 Ctrl(⌘)+Z 등 브라우저 되돌리기를 앱 기록으로 */
  onUndo?: () => void;
  onRedo?: () => void;
  report: PatternReport;
  warnings: ParseWarning[];
  /** 영어로 적은 줄을 읽었으면 상태줄에 알린다 */
  english?: boolean;
  startLabel: string;
  /** 도안 아래 안내 (예: 다리 잇기의 다리 파트) */
  notes?: string[];
  /** 작성법 창 (밖에서 열고 닫을 때 — 도움말 메뉴) */
  guide?: GuideTopic | null;
  onGuide?: (t: GuideTopic | null) => void;
  /** 단마다 적힌 줄 번호 (parsed.rounds[].line) — 줄 옆 단 표시에 쓴다 */
  roundLines?: number[];
  /** 뜨는 중 모드: 지금 단 (parsed.rounds 순서) — 글은 읽기만, 지금 단 줄 강조 · 다 뜬 줄 흐리게 */
  knit?: number | null;
  /** 뜨는 중: 글 칸의 단 줄을 누르면 그 단(순서)으로 */
  onKnitJump?: (i: number) => void;
  /** 커서가 있는 줄의 단 (parsed.rounds 순서) — 도식에서 그 단을 강조한다 */
  onCursorRound?: (r: number | null) => void;
  /** «크게 쓰기» — 화면 반은 글, 반은 도식 */
  wide?: boolean;
  onWide?: (v: boolean) => void;
  /** «반복 줄여 쓰기» 로 바뀔 줄 수 — 0 이면 칩을 숨긴다 */
  compactCount?: number;
  onCompact?: () => void;
  /** 시작 방법 줄을 여기에 보일지 (크게 쓰기 — 파츠 칸이 없을 때) */
  showStart?: boolean;
  /** 이 도안에서 쓴 코 («넣기» 의 코 이름) */
  used?: StitchId[];
  /** 빈 도안의 시작 카드 — 프리셋 적용 */
  onPreset?: (key: string) => void;
  /** 지금 파츠 모양 — 시작 고르기에서 처음 펼칠 섹션 */
  shape?: Shape;
  /** 소개 페이지 체험: 제목 줄 · 넣기 줄 · 작성법을 빼고 글 칸과 상태줄만 */
  mini?: boolean;
}

export function PatternEditor({ text, onChange, report, warnings, english = false, startLabel, notes = [], guide: guideProp, onGuide, roundLines = [], onCursorRound, wide = false, onWide, compactCount = 0, onCompact, showStart = false, used = [], onPreset, shape = 'circle', onUndo, onRedo, mini = false, knit = null, onKnitJump }: Props) {
  const t = useTranslations('editor');
  const [ownGuide, setOwnGuide] = useState<GuideTopic | null>(null);
  const guide = guideProp !== undefined ? guideProp : ownGuide;
  const setGuide = onGuide ?? setOwnGuide;
  const ref = useRef<HTMLTextAreaElement>(null);
  const [view, setView] = usePatternView();
  const marks = useMemo(() => lineMarks(text, roundLines, report, warnings), [text, roundLines, report, warnings]);
  const [curLine, setCurLine] = useState<number | null>(null);
  const knitLines = useMemo(() => (knit == null ? undefined : knitLineStates(marks, knit)), [marks, knit]);
  const knitting = knitLines !== undefined;
  // 뜨는 중: 단을 넘기면 그 줄이 보이게
  useEffect(() => {
    if (knit == null) return;
    const line = (roundLines[knit] ?? 1) - 1;
    document.querySelector(`[data-knitting] [data-line="${line}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [knit, roundLines]);

  // 커서가 있는 줄의 단을 도식에 알린다 (범위 단이면 마지막 단)
  const cursorRef = useRef(onCursorRound);
  cursorRef.current = onCursorRound;
  const curRound = curLine == null ? null : (marks[curLine]?.rounds.at(-1) ?? null);
  useEffect(() => cursorRef.current?.(curRound), [curRound]);
  useEffect(() => () => cursorRef.current?.(null), []);

  /** 글이 바뀐 뒤(다시 그린 뒤) 옮길 커서 — 버튼으로 넣은 글 · 되돌리기 */
  const caretRef = useRef<{ pos: number; focus: boolean } | null>(null);
  useLayoutEffect(() => {
    const c = caretRef.current;
    const ta = ref.current;
    if (!c || !ta) return;
    caretRef.current = null;
    const pos = Math.min(c.pos, ta.value.length);
    if (c.focus) ta.focus({ preventScroll: true });
    ta.setSelectionRange(pos, pos);
    const line = lineAt(ta.value, pos);
    setCurLine(line);
    ta.closest('section')?.querySelector(`[data-line="${line}"]`)?.scrollIntoView({ block: 'nearest' });
  });
  // 되돌리기 · 다시 실행이 커서 자리를 알려 준다 (도식에서 눌렀으면 포커스는 그대로)
  useEffect(() => onPatternCaret((pos, focus) => (caretRef.current = { pos, focus })), []);

  /**
   * [start, end) 를 글로 바꾸고 커서를 그 뒤(back 만큼 앞)에 둔다.
   * label 을 붙여 앱 되돌리기 기록에 한 단계로 남긴다 (손으로 친 글과 묶지 않는다).
   */
  const replaceRange = (value: string, start: number, end: number, str: string, label: string, back = 0) => {
    const pos = start + str.length - back;
    caretRef.current = { pos, focus: true };
    onChange(value.slice(0, start) + str + value.slice(end), { label, caret: pos });
  };

  const insert = (snippet: string, label = t('undoLabel.insert', { text: snippet.trim() }), back = 0) => {
    const ta = ref.current;
    if (!ta) return;
    const { selectionStart: a, selectionEnd: b, value } = ta;
    replaceRange(value, a, b, insertSeparator(value.slice(0, a)) + snippet, label, back);
  };

  /** 매뉴얼 예시는 줄 단위로 넣는다 (커서가 줄 중간이면 다음 줄에) */
  const insertLines = (code: string, label = t('undoLabel.example')) => {
    const ta = ref.current;
    const value = ta?.value ?? text;
    const at = ta ? ta.selectionEnd : value.length;
    const lineEnd = value.indexOf('\n', at);
    const cut = lineEnd === -1 ? value.length : lineEnd;
    const lead = cut === 0 ? '' : '\n';
    setGuide(null);
    replaceRange(value, cut, cut, lead + code, label);
  };

  /** «+ 다음 단» — 마지막 단을 본떠 맨 끝에 한 줄 (번호만 하나 올림) */
  const addNextRound = () => {
    const ta = ref.current;
    const value = ta?.value ?? text;
    const body = value.replace(/\s+$/, '');
    const add = (body === '' ? '' : '\n') + nextRoundLine(value, roundLines);
    replaceRange(value, body.length, value.length, add, t('undoLabel.nextRound'));
  };

  /** 넣기 › 자동으로 만들기 — 만든 줄들을 맨 끝에 (마지막 단 다음) */
  const [auto, setAuto] = useState<AutoKind | null>(null);
  const lastNo = roundLines.length > 0 ? Number(/^(\d+)/.exec(nextRoundLine(text, roundLines))?.[1] ?? roundLines.length + 1) - 1 : 0;
  const addAutoRounds = (lines: string[], kind: AutoKind) => {
    const ta = ref.current;
    const value = ta?.value ?? text;
    const body = value.replace(/\s+$/, '');
    const add = (body === '' ? '' : '\n') + lines.join('\n');
    replaceRange(value, body.length, value.length, add, t(kind === 'inc' ? 'undoLabel.autoInc' : 'undoLabel.autoDec'));
  };

  // 팔레트 기호를 누르면 (이 칸에 커서가 있을 때) 커서 자리에 뜨기 이름 (문의 #40)
  const insertRef = useRef(insert);
  // 뜨는 중에는 팔레트를 눌러도 글을 고치지 않는다
  insertRef.current = knitting ? () => {} : insert;
  useEffect(() => onInsertStitch((sym) => insertRef.current(`${stitchWord({ sym })} `)), []);

  /** 기호 보기에서 줄을 누르면 «글자» 보기의 그 줄 끝으로 */
  const editLine = (line: number) => {
    setView('text');
    requestAnimationFrame(() => {
      const ta = ref.current;
      if (!ta) return;
      const lines = ta.value.split('\n');
      const pos = lines.slice(0, line + 1).join('\n').length;
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(pos, pos);
      // 코드로 옮긴 커서는 select 이벤트가 안 와서 지금 줄을 직접 맞춘다 (다음 오류 · 주의 줄로 이어 가게)
      setCurLine(line);
      ta.closest('section')?.querySelector(`[data-line="${line}"]`)?.scrollIntoView({ block: 'center' });
    });
  };

  /** 확인할 줄 (⚠) — 오류(빨강) · 주의(주황)를 따로 센다. 상태줄 뱃지를 누르면 그 종류의 다음 줄로 */
  const errLines = marks.flatMap((m, i) => (m.status === 'error' ? [i] : []));
  const warnLines = marks.flatMap((m, i) => (m.status === 'warn' ? [i] : []));
  /** 기호 보기에서는 단 단위로 센다 */
  const nErr = view === 'text' ? errLines.length : report.rounds.filter((r) => r.status === 'error').length;
  const nWarn = view === 'text' ? warnLines.length : report.rounds.filter((r) => r.status === 'warn').length;
  const goNext = (lines: number[]) => {
    if (view !== 'text') return setGuide('warnings');
    const next = lines.find((i) => curLine == null || i > curLine) ?? lines[0];
    if (next != null) editLine(next);
  };
  /** 커서 줄이 확인할 줄이면 그 까닭을 상태줄에 */
  const curMark = curLine == null ? null : marks[curLine];
  const curMsg = curMark && (curMark.status === 'error' || curMark.status === 'warn') ? curMark.messages[0] : null;
  const empty = !text.trim();

  /** 휴대폰 자판 위 기호 줄 — 입력 중일 때만 */
  const typeSym = (s: string, back = 0) => insert(s, t('undoLabel.symbol', { text: s.trim() }), back);
  const keep = (e: React.PointerEvent) => e.preventDefault();

  return (
    <section className={`${styles.section} ${styles.editor}`}>
      {!mini && <div className={styles.sectionTitle}>
        <span className={styles.titleText}>{t('title')}</span>
        <span className={styles.titleSide}>
          <Segmented
            label={t('viewGroup')}
            value={view}
            onChange={setView}
            options={[
              { value: 'text', label: t('viewText') },
              { value: 'symbol', label: t('viewSymbol'), tip: t('viewSymbolTip') },
            ]}
          />
          {onWide && (
            <button type="button" className={styles.iconBtn} onClick={() => onWide(!wide)} data-tip={wide ? t('wideOff') : t('wideOn')} aria-label={wide ? t('wideOff') : t('wideOn')}>
              {wide ? '⤡' : '⤢'}
            </button>
          )}
          <button type="button" className={`${styles.iconBtn} ${styles.guideIcon}`} onClick={() => setGuide('top')} data-tip={t('guideTip')} aria-label={t('guide')}>
            <LineIcon e="📖" />
          </button>
        </span>
      </div>}
      {/* 시작 방법 — 보통은 파츠 칸 요약줄에 늘 전체를 보인다. 크게 쓰기는 파츠 칸이 없어 여기에 (12-15) */}
      {showStart && <div className={styles.startLine}>{startLabel}</div>}
      {view === 'symbol' && !knitting ? (
        <SymbolView text={text} onEditLine={editLine} />
      ) : (
        <PatternField
          ref={ref}
          value={text}
          onChange={onChange}
          marks={marks}
          curLine={curLine}
          onCursor={(el) => setCurLine(el ? lineAt(el.value, el.selectionStart) : null)}
          onWarnHelp={mini ? undefined : () => setGuide('warnings')}
          onUndo={onUndo}
          onRedo={onRedo}
          placeholder={t('placeholder')}
          label={t('fieldLabel')}
          knitLines={knitLines}
          onKnitLine={(line) => {
            // 범위 줄(3~5단)은 지금 단이 그 안이면 그대로, 아니면 범위 첫 단으로
            const rs = marks[line]?.rounds ?? [];
            if (!rs.length || (knit != null && rs.includes(knit))) return;
            onKnitJump?.(rs[0]);
          }}
        />
      )}
      {view === 'text' && empty && onPreset && !knitting && (
        <StartPicker
          shape={shape}
          onPick={(key) => (key === 'join' ? onChange(`${JOIN_START_LINE}\n`, { label: t('undoLabel.start') }) : onPreset(key))}
        />
      )}

      {/* 상태줄 — 콧수 검증 한 줄 요약 + 반복 줄이기 제안 */}
      <div className={styles.status} hidden={empty && view === 'text' && !!onPreset}>
        {report.rounds.length === 0 ? (
          <span className={styles.stMuted}>{t('statusEmpty')}</span>
        ) : nErr || nWarn ? (
          <>
            {nErr > 0 && (
              <button type="button" className={`${styles.stBad} ${styles.err}`} onPointerDown={keep} onClick={() => goNext(errLines)} data-tip={t('statusNextErr')}>
                <LineIcon e="⚠" /> {t('statusErr', { count: nErr })} ›
              </button>
            )}
            {nWarn > 0 && (
              <button type="button" className={`${styles.stBad} ${styles.warn}`} onPointerDown={keep} onClick={() => goNext(warnLines)} data-tip={t('statusNextWarn')}>
                <LineIcon e="⚠" /> {t('statusWarn', { count: nWarn })} ›
              </button>
            )}
          </>
        ) : (
          <span className={styles.stOk}>✓ {t('statusOk', { rounds: report.rounds.length, last: lastStitches(report) })}</span>
        )}
        {english && report.rounds.length > 0 && <span className={styles.stMuted}>· {t('statusEnglish')}</span>}
        {curMsg && view === 'text' && (
          <span className={`${styles.stMsg} ${curMark?.status === 'error' ? styles.err : styles.warn}`} data-tip={curMark?.messages.join('\n')}>
            {curMark?.label ?? t('lineFallback', { n: (curLine ?? 0) + 1 })}: {curMsg}
          </span>
        )}
        {compactCount > 0 && onCompact && (
          <button type="button" className={styles.stCompact} onPointerDown={keep} onClick={onCompact} data-tip={t('compactTip')}>
            <LineIcon e="💡" /> {t('compact', { count: compactCount })}
          </button>
        )}
      </div>

      {view === 'text' && !mini && !knitting && (
        <div className={styles.insertRow} role="group" aria-label={t('insertTitle')} data-focus={curLine != null || undefined}>
          <button type="button" className={`${styles.chip} ${styles.nextChip}`} onPointerDown={keep} onClick={addNextRound} data-tip={t('nextRoundTip')}>
            {t('nextRound')}
          </button>
          <button type="button" className={`${styles.chip} ${styles.memoChip}`} onPointerDown={keep} onClick={() => insertLines(MEMO_SNIPPET, t('undoLabel.memo'))} data-tip={t('memoTip')} aria-label={t('memo')}>
            {/* 휴대폰에서 쓰는 중에는 기호 키 자리를 내주려고 짧게 (숨기지 않는다) */}
            <span className={styles.memoLong}>{t('memo')}</span>
            <span className={styles.memoShort} aria-hidden>
              + #
            </span>
          </button>
          <span className={styles.symRow} role="group" aria-label={t('symRow')}>
            <button type="button" className={styles.symKey} onPointerDown={keep} onClick={() => typeSym('() x ', 4)}>
              ( ) x
            </button>
            {['×', '∨', '∧'].map((k) => (
              <button key={k} type="button" className={styles.symKey} onPointerDown={keep} onClick={() => typeSym(`${k} `)}>
                {k}
              </button>
            ))}
          </span>
          <InsertPanel used={used} onInsert={(s) => insert(s)} onAllStitches={() => setGuide('stitches')} onAuto={setAuto} />
        </div>
      )}

      {view !== 'text' && !knitting && (
        <div className={styles.report}>
          <ol className={styles.roundList}>
            {/* 단 번호는 사용자가 쓴 글에서 오므로 겹칠 수 있다 (예: "1단"을 두 번) → 순서로 key */}
            {report.rounds.map((r, i) => (
              <li key={i} className={styles[r.status]}>
                <b>{t('roundCount', { n: r.number })}</b> {t('stitchCount', { n: r.stitches })}
                {r.chainSpaces > 0 && <span className={styles.dim}>{t('chainSpaces', { n: r.chainSpaces })}</span>}
                {r.messages.map((m, j) => (
                  <div key={j} className={styles.msg}>
                    <IconText text={m} />
                  </div>
                ))}
              </li>
            ))}
          </ol>
          {warnings.map((w, i) => (
            <div key={i} className={`${styles.msg} ${styles.warn}`}>
              <IconText text={t('warnLine', { line: w.line, msg: w.msg })} />
            </div>
          ))}
          {(nErr > 0 || nWarn > 0 || warnings.length > 0) && (
            <button type="button" className={styles.linkBtn} onClick={() => setGuide('warnings')}>
              {t('symbolWarnHelp')}
            </button>
          )}
        </div>
      )}
      {notes.map((n, i) => (
        <div key={`n${i}`} className={styles.msg}>
          ℹ️ {n}
        </div>
      ))}

      {!mini && <AutoRoundsDialog kind={auto} onClose={() => setAuto(null)} lastNo={lastNo} lastCount={lastStitches(report)} onInsert={addAutoRounds} />}
      {!mini && <GuideDialog open={guide !== null} topic={guide ?? 'top'} onClose={() => setGuide(null)} onInsert={(code) => insertLines(code)} />}
    </section>
  );
}
