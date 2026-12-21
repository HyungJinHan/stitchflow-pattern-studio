'use client';

import { forwardRef, useEffect, useRef, useState } from 'react';
import type { LineMark } from '@/lib/crochet/lineMarks';
import type { KnitState } from '@/lib/knit';
import { PATTERN_TEXT_ATTR } from '@/lib/client/patternInsert';
import { useTranslations } from 'next-intl';
import styles from './PatternField.module.css';
import { IconText, LineIcon } from '@/components/common/LineIcon';

interface Props {
  value: string;
  onChange: (text: string) => void;
  marks: LineMark[];
  /** 커서가 있는 줄 (0부터, 입력란 밖이면 null) */
  curLine: number | null;
  onCursor: (el: HTMLTextAreaElement | null) => void;
  /** «경고 뜻 보기» */
  onWarnHelp?: () => void;
  placeholder?: string;
  /** 입력란 이름 (화면 읽기) */
  label?: string;
  /** 브라우저 되돌리기(편집 메뉴 · 흔들기 등)를 앱 기록으로 */
  onUndo?: () => void;
  onRedo?: () => void;
  /** 뜨는 중 모드: 글을 고치지 않고, 줄마다 다 뜬 줄 · 지금 줄을 표시한다 (긴 줄도 접지 않고 다 보인다) */
  knitLines?: (KnitState | undefined)[];
  /** 뜨는 중: 줄을 누르면 (0부터) */
  onKnitLine?: (line: number) => void;
}

/**
 * 서술형 도안 입력란 — 코드 편집기처럼 줄마다 왼쪽에 단 표시(콧수 ✓ · ⚠ · 📝)를 붙인다.
 *  뒤에 같은 글을 줄별로 그린 «거울» 이 깔리고(줄 강조 · 메모 색 · 물결 밑줄), 그 위에 투명한 textarea 가 겹친다.
 *  거울이 줄 높이를 정하니 줄이 꺾여도 표시가 그 줄 옆에 붙는다. 입력란은 남은 높이를 채우고 안에서 스크롤한다.
 *  읽을 때(포커스 밖)는 긴 줄을 한 줄로 접어 «…» 로 줄이고, 쓰는 동안에는 모든 줄을 꺾어 전부 보인다.
 *  (한 textarea 를 겹쳐 쓰는 구조라 커서 줄만 펼칠 수는 없다 — 그러려면 편집기 라이브러리가 필요하다)
 */
export const PatternField = forwardRef<HTMLTextAreaElement, Props>(function PatternField(
  { value, onChange, marks, curLine, onCursor, onWarnHelp, placeholder, label, onUndo, onRedo, knitLines, onKnitLine },
  ref,
) {
  const t = useTranslations('editor');
  const lines = value.split('\n');
  const [open, setOpen] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // 브라우저의 글자 되돌리기 대신 앱 기록(글 · 도식 한 줄)으로 되돌린다
  const historyRef = useRef({ onUndo, onRedo });
  historyRef.current = { onUndo, onRedo };
  useEffect(() => {
    const ta = box.current?.querySelector('textarea');
    if (!ta) return;
    const h = (e: InputEvent) => {
      const fn = e.inputType === 'historyUndo' ? historyRef.current.onUndo : e.inputType === 'historyRedo' ? historyRef.current.onRedo : undefined;
      if (!fn) return;
      e.preventDefault();
      fn();
    };
    ta.addEventListener('beforeinput', h);
    return () => ta.removeEventListener('beforeinput', h);
  }, []);

  // 글이 바뀌어 그 줄이 사라지면 까닭 창을 닫는다
  useEffect(() => {
    if (open != null && !marks[open]?.messages.length) setOpen(null);
  }, [marks, open]);

  useEffect(() => {
    if (open == null) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (e.target instanceof Element && e.target.closest(`.${styles.pop}, .${styles.gBtn}`)) return;
      setOpen(null);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const cursor = (e: React.SyntheticEvent<HTMLTextAreaElement>) => onCursor(e.currentTarget);

  /** 펼친 뒤 커서 줄이 보이게 (접힌 줄이 꺾이며 아래로 밀린다) */
  const revealCaret = (ta: HTMLTextAreaElement) =>
    requestAnimationFrame(() => {
      const line = ta.value.slice(0, ta.selectionStart).split('\n').length - 1;
      box.current?.querySelector(`[data-line="${line}"]`)?.scrollIntoView({ block: 'nearest' });
    });

  return (
    <div
      className={styles.field}
      ref={box}
      data-collapsed={focused || knitLines ? undefined : ''}
      data-knitting={knitLines ? '' : undefined}
      onPointerDown={(e) => {
        // 글 아래 빈 곳을 눌러도 입력란으로 (맨 끝에 커서)
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        const ta = box.current?.querySelector('textarea');
        if (!ta) return;
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
      }}
    >
      <div className={styles.inner}>
      <div className={styles.rows}>
        {lines.map((line, i) => {
          const m = marks[i];
          const bad = m && (m.status === 'error' || m.status === 'warn');
          return (
            <div key={i} className={styles.row} data-cur={(!knitLines && curLine === i) || undefined} data-knit={knitLines?.[i]} data-line={i}>
              <div className={styles.gutter} data-status={m?.status}>
                <Gutter mark={m} onOpen={() => setOpen(open === i ? null : i)} />
              </div>
              <div className={styles.mirror} data-memo={m?.kind === 'memo' || undefined} data-bad={bad ? m.status : undefined}>
                {line.length ? <span>{line}</span> : '​'}
              </div>
              {open === i && m && (
                <div className={styles.pop} data-status={m.status} role="dialog" aria-label={t('lineCheck', { label: m.label ?? t('lineFallback', { n: i + 1 }) })}>
                  <b>{m.label ?? t('lineFallback', { n: i + 1 })}</b>
                  {m.messages.map((msg) => (
                    <p key={msg}><IconText text={msg} /></p>
                  ))}
                  {onWarnHelp && (
                    <button
                      type="button"
                      className={styles.popLink}
                      onClick={() => {
                        setOpen(null);
                        onWarnHelp();
                      }}
                    >
                      {t('warnHelp')}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {!value && placeholder && <div className={styles.placeholder}>{placeholder}</div>}
      </div>
      <textarea
        ref={ref}
        {...{ [PATTERN_TEXT_ATTR]: '' }}
        className={styles.input}
        value={value}
        readOnly={!!knitLines}
        spellCheck={false}
        aria-label={label ?? t('fieldLabel')}
        onChange={(e) => {
          onChange(e.target.value);
          onCursor(e.currentTarget);
        }}
        onSelect={cursor}
        onClick={
          knitLines && onKnitLine
            ? (e) => {
                const ta = e.currentTarget;
                onKnitLine(ta.value.slice(0, ta.selectionStart).split('\n').length - 1);
              }
            : undefined
        }
        onFocus={(e) => {
          setFocused(true);
          cursor(e);
          revealCaret(e.currentTarget);
        }}
        onBlur={() => {
          setFocused(false);
          onCursor(null);
        }}
      />
      </div>
    </div>
  );
});

function Gutter({ mark, onOpen }: { mark?: LineMark; onOpen: () => void }) {
  const t = useTranslations('editor');
  if (!mark) return null;
  if (mark.kind === 'start') return <span className={styles.gDim}>{t('gutterStart')}</span>;
  if (mark.kind === 'memo') return <span aria-label={t('gutterMemo')}><LineIcon e="📝" /></span>;
  if (mark.kind === 'none') return null;
  const bad = mark.status === 'error' || mark.status === 'warn';
  const body = (
    <>
      {mark.label && <span className={styles.gLabel}>{mark.label}</span>}
      {mark.count != null && <span className={styles.gCount}>{mark.count}</span>}
      <span className={styles.gIcon}>{bad ? <LineIcon e="⚠" /> : '✓'}</span>
    </>
  );
  if (!bad) return <span className={styles.gOk}>{body}</span>;
  return (
    // 누를 때 입력란 포커스를 지킨다 — 포커스가 빠지면 줄이 접혀 누른 자리가 움직인다
    <button type="button" className={styles.gBtn} onPointerDown={(e) => e.preventDefault()} onClick={onOpen} data-tip={t('whyTip')}>
      {body}
    </button>
  );
}
