'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { GuideDialog, type GuideTopic } from '@/components/dialogs/GuideDialog';
import type { PatternReport } from '@/lib/crochet/validate';
import type { ParseWarning } from '@/lib/crochet/types';
import { usePatternView } from '@/hooks/usePatternView';
import { insertSeparator, onInsertStitch, PATTERN_TEXT_ATTR } from '@/lib/client/patternInsert';
import { stitchWord } from '@/lib/crochet/serialize';
import { lineAt, lineMarks, nextRoundLine } from '@/lib/crochet/lineMarks';
import { PatternField } from './PatternField';
import { SymbolView } from './SymbolView';
import styles from './Panel.module.css';

const SNIPPETS = [
  { label: '시작: 매직링 (나선)', text: '시작: 매직링' },
  { label: '시작: 원형뜨기', text: '시작: 원형뜨기' },
  { label: '시작: 사슬', text: '시작: 사슬 10코' },
  { label: '시작: 다리 잇기', text: '시작: 다리 잇기 (다리, 사슬 3)' },
  { label: '짧은뜨기', text: '짧은뜨기 6코' },
  { label: '늘리기 ∨', text: '늘리기 6번' },
  { label: '줄이기 ∧', text: '줄이기 6번' },
  { label: '반복 ( ) x', text: '(짧은뜨기 1, 늘리기 1) x 6' },
  { label: '뒷이랑', text: '뒷이랑 짧은뜨기 18코' },
  { label: '한길긴뜨기', text: '한길긴뜨기 3' },
];
/** 기호가 없는 동작 · 실 바꾸기 등은 지금 줄 아래에 «#» 메모 줄로 (문의 #70) */
const MEMO_SNIPPET = '# 메모: ';

interface Props {
  text: string;
  onChange: (text: string) => void;
  report: PatternReport;
  warnings: ParseWarning[];
  startLabel: string;
  /** 도안 아래 안내 (예: 다리 잇기의 다리 파트) */
  notes?: string[];
  /** 작성법 창 (밖에서 열고 닫을 때 — 도움말 메뉴) */
  guide?: GuideTopic | null;
  onGuide?: (t: GuideTopic | null) => void;
  /** 단마다 적힌 줄 번호 (parsed.rounds[].line) — 줄 옆 단 표시에 쓴다 */
  roundLines?: number[];
  /** 커서가 있는 줄의 단 (parsed.rounds 순서) — 도식에서 그 단을 강조한다 */
  onCursorRound?: (r: number | null) => void;
  /** «크게 쓰기» — 화면 반은 글, 반은 도식 */
  wide?: boolean;
  onWide?: (v: boolean) => void;
  /** «반복 줄여 쓰기» 로 바뀔 줄 수 — 0 이면 칩을 숨긴다 */
  compactCount?: number;
  onCompact?: () => void;
}

const TIPS_KEY = 'stitchflow:editorTips';

export function PatternEditor({ text, onChange, report, warnings, startLabel, notes = [], guide: guideProp, onGuide, roundLines = [], onCursorRound, wide = false, onWide, compactCount = 0, onCompact }: Props) {
  const [ownGuide, setOwnGuide] = useState<GuideTopic | null>(null);
  const guide = guideProp !== undefined ? guideProp : ownGuide;
  const setGuide = onGuide ?? setOwnGuide;
  const ref = useRef<HTMLTextAreaElement>(null);
  const [view, setView] = usePatternView();
  const marks = useMemo(() => lineMarks(text, roundLines, report, warnings), [text, roundLines, report, warnings]);
  const [curLine, setCurLine] = useState<number | null>(null);
  const [tips, setTips] = useState(false);
  useEffect(() => setTips(localStorage.getItem(TIPS_KEY) === '1'), []);
  const toggleTips = () =>
    setTips((v) => {
      localStorage.setItem(TIPS_KEY, v ? '0' : '1');
      return !v;
    });

  // 커서가 있는 줄의 단을 도식에 알린다 (범위 단이면 마지막 단)
  const cursorRef = useRef(onCursorRound);
  cursorRef.current = onCursorRound;
  const curRound = curLine == null ? null : (marks[curLine]?.rounds.at(-1) ?? null);
  useEffect(() => cursorRef.current?.(curRound), [curRound]);
  useEffect(() => () => cursorRef.current?.(null), []);

  const insert = (snippet: string) => {
    const ta = ref.current;
    if (!ta) return;
    const { selectionStart: a, selectionEnd: b, value } = ta;
    const before = value.slice(0, a);
    const sep = insertSeparator(before);
    const next = before + sep + snippet + value.slice(b);
    onChange(next);
    requestAnimationFrame(() => {
      ta.focus();
      const pos = a + sep.length + snippet.length;
      ta.setSelectionRange(pos, pos);
    });
  };

  /** 매뉴얼 예시는 줄 단위로 넣는다 (커서가 줄 중간이면 다음 줄에) */
  const insertLines = (code: string) => {
    const ta = ref.current;
    const value = ta?.value ?? text;
    const at = ta ? ta.selectionEnd : value.length;
    const lineEnd = value.indexOf('\n', at);
    const cut = lineEnd === -1 ? value.length : lineEnd;
    const before = value.slice(0, cut);
    const lead = before === '' ? '' : '\n';
    onChange(before + lead + code + value.slice(cut));
    setGuide(null);
    requestAnimationFrame(() => {
      if (!ta) return;
      ta.focus();
      const pos = cut + lead.length + code.length;
      ta.setSelectionRange(pos, pos);
    });
  };

  /** «+ 다음 단» — 마지막 단을 본떠 맨 끝에 한 줄 (번호만 하나 올림) */
  const addNextRound = () => {
    const ta = ref.current;
    const value = ta?.value ?? text;
    const body = value.replace(/\s+$/, '');
    const lead = body === '' ? '' : '\n';
    const next = body + lead + nextRoundLine(value, roundLines);
    onChange(next);
    requestAnimationFrame(() => {
      if (!ta) return;
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(next.length, next.length);
      const rows = ta.closest('section')?.querySelectorAll('[data-line]');
      rows?.[rows.length - 1]?.scrollIntoView({ block: 'nearest' });
    });
  };

  // 팔레트 기호를 누르면 (이 칸에 커서가 있을 때) 커서 자리에 뜨기 이름 (문의 #40)
  const insertRef = useRef(insert);
  insertRef.current = insert;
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
      ta.closest('section')?.querySelector(`[data-line="${line}"]`)?.scrollIntoView({ block: 'center' });
    });
  };

  const errors = report.rounds.filter((r) => r.status !== 'ok');
  /** 확인할 줄 (⚠) — 요약에서 누르면 그 줄로 */
  const badLines = marks.flatMap((m, i) => (m.status === 'error' || m.status === 'warn' ? [{ i, m }] : []));
  const problems = view === 'text' ? badLines.length : errors.length;
  const hasError = view === 'text' ? badLines.some(({ m }) => m.status === 'error') : errors.some((e) => e.status === 'error');

  return (
    <section className={`${styles.section} ${styles.editor}`}>
      <div className={styles.sectionTitle}>
        <span className={styles.titleText}>서술형 도안</span>
        <span className={styles.titleSide}>
          <span className={styles.viewSeg} role="group" aria-label="서술형 도안 보기">
            <button type="button" aria-pressed={view === 'text'} onClick={() => setView('text')}>
              글자
            </button>
            <button type="button" aria-pressed={view === 'symbol'} onClick={() => setView('symbol')} data-tip="뜨기를 도식과 같은 기호 그림으로 보기">
              기호
            </button>
          </span>
          {onWide && (
            <button type="button" className={styles.wideBtn} onClick={() => onWide(!wide)} data-tip={wide ? '원래 크기로 (Esc)' : '화면 반을 서술형 도안으로 넓혀 씁니다'}>
              {wide ? '⤡ 작게' : '⤢ 크게 쓰기'}
            </button>
          )}
          <button type="button" className={styles.guideBtn} onClick={() => setGuide('top')}>
            📖 작성법
          </button>
        </span>
      </div>
      {/* 시작 방법은 제목 아래 한 줄로 늘 전체를 보인다 — 단 마무리를 정하는 정보라 «…» 로 가리지 않는다 (12-15) */}
      <div className={styles.startLine}>{startLabel}</div>
      {view === 'symbol' ? (
        <SymbolView text={text} onEditLine={editLine} />
      ) : (
        <PatternField
          ref={ref}
          value={text}
          onChange={onChange}
          marks={marks}
          curLine={curLine}
          onCursor={(el) => setCurLine(el ? lineAt(el.value, el.selectionStart) : null)}
          onWarnHelp={() => setGuide('warnings')}
          placeholder={'시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n# 메모: 기호가 없는 동작은 줄 앞에 # (예: 앞코를 바늘에 걸고 다음 코로)'}
        />
      )}
      {view === 'text' && (
        <div className={styles.chips} role="group" aria-label="빠른 입력">
          <span className={styles.chipsLabel}>빠른 입력</span>
          <button type="button" className={`${styles.chip} ${styles.nextChip}`} onClick={addNextRound} data-tip="마지막 단을 그대로 본떠 번호만 하나 올린 줄을 맨 끝에 넣습니다">
            + 다음 단
          </button>
          <button type="button" className={`${styles.chip} ${styles.memoChip}`} onClick={() => insertLines(MEMO_SNIPPET)} data-tip="지금 줄 아래에 메모 줄을 넣어요. 기호가 없는 동작은 메모로 적어 두세요">
            + # 메모
          </button>
          {SNIPPETS.map((s) => (
            <button key={s.label} type="button" className={styles.chip} onClick={() => insert(s.text)}>
              + {s.label}
            </button>
          ))}
          {compactCount > 0 && onCompact && (
            <button
              type="button"
              className={`${styles.chip} ${styles.compactChip}`}
              onClick={onCompact}
              data-tip="풀어 쓴 반복을 ( … ) x 12 처럼 줄여 써요. 누르면 바뀔 줄을 먼저 보여 드려요 (코 순서는 그대로)"
            >
              ⇣ 반복 줄여 쓰기 · {compactCount}줄
            </button>
          )}
        </div>
      )}
      {view === 'text' && (
        <button type="button" className={styles.tipsToggle} aria-expanded={tips} onClick={toggleTips}>
          <span aria-hidden>💡</span> {tips ? '쓰는 법 접기 ▴' : '쓰는 법 보기 ›'}
        </button>
      )}
      {view === 'text' && tips && (
        <div className={styles.tips}>
          <p className={styles.hint}>커서를 둔 채 «기호» 판의 기호를 누르면 그 자리에 뜨기 이름이 들어갑니다. × 6 · V 6 처럼 기호로 적어도 됩니다.</p>
          <p className={`${styles.hint} ${styles.memoHint}`}>
            📝 기호가 없는 동작은 줄 앞에 <code>#</code> 을 붙여 메모로 적어요. 예: <code># 3단 마지막: 앞코를 바늘에 걸고 다음 코로</code>
          </p>
          <p className={styles.hint}>줄 왼쪽에 그 단의 콧수가 나옵니다. ⚠ 를 누르면 까닭을 볼 수 있어요.</p>
          <p className={styles.hint}>«+ 다음 단» 을 누르면 마지막 단을 본떠 번호만 올린 줄이 맨 끝에 들어가요. 달라지는 곳만 고치세요.</p>
        </div>
      )}

      <div className={styles.report}>
        <div className={`${styles.reportHead} ${report.ok && !problems ? styles.ok : hasError ? styles.err : styles.warn}`}>
          {report.rounds.length === 0
            ? '단이 없습니다'
            : report.ok && !problems
              ? `콧수 검증 통과 · ${report.rounds.length}단`
              : `확인 필요 ${problems}건`}
        </div>
        {view === 'text' ? (
          badLines.length > 0 && (
            <div className={styles.badLines}>
              {badLines.map(({ i, m }) => (
                <button key={i} type="button" className={m.status === 'error' ? styles.err : styles.warn} onClick={() => editLine(i)} data-tip={m.messages.join('\n')}>
                  ⚠ {m.label ?? `${i + 1}번째 줄`}
                </button>
              ))}
            </div>
          )
        ) : (
          <ol className={styles.roundList}>
            {/* 단 번호는 사용자가 쓴 글에서 오므로 겹칠 수 있다 (예: "1단"을 두 번) → 순서로 key */}
            {report.rounds.map((r, i) => (
              <li key={i} className={styles[r.status]}>
                <b>{r.number}단</b> {r.stitches}코
                {r.chainSpaces > 0 && <span className={styles.dim}> + 사슬 {r.chainSpaces}</span>}
                {r.messages.map((m, j) => (
                  <div key={j} className={styles.msg}>
                    {m}
                  </div>
                ))}
              </li>
            ))}
          </ol>
        )}
        {notes.map((n, i) => (
          <div key={`n${i}`} className={styles.msg}>
            ℹ️ {n}
          </div>
        ))}
        {view !== 'text' && warnings.map((w, i) => (
          <div key={i} className={`${styles.msg} ${styles.warn}`}>
            {w.line}번째 줄: {w.msg}
          </div>
        ))}
        {(errors.length > 0 || warnings.length > 0) && (
          <button type="button" className={styles.linkBtn} onClick={() => setGuide('warnings')}>
            경고 뜻 보기 ›
          </button>
        )}
        <p className={styles.hint}>기둥 사슬(○)과 마무리 빼뜨기(●)는 콧수에 포함하지 않습니다. «기둥포함» 을 붙인 단만 기둥을 첫 코로 셉니다.</p>
      </div>

      <GuideDialog open={guide !== null} topic={guide ?? 'top'} onClose={() => setGuide(null)} onInsert={insertLines} />
    </section>
  );
}
