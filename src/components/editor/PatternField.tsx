'use client';

import { forwardRef, useEffect, useState } from 'react';
import type { LineMark } from '@/lib/crochet/lineMarks';
import { PATTERN_TEXT_ATTR } from '@/lib/client/patternInsert';
import styles from './PatternField.module.css';

interface Props {
  value: string;
  onChange: (text: string) => void;
  marks: LineMark[];
  /** 커서가 있는 줄 (0부터, 입력란 밖이면 null) */
  curLine: number | null;
  onCursor: (el: HTMLTextAreaElement | null) => void;
  /** «경고 뜻 보기» */
  onWarnHelp: () => void;
  placeholder?: string;
}

/**
 * 서술형 도안 입력란 — 코드 편집기처럼 줄마다 왼쪽에 단 표시(콧수 ✓ · ⚠ · 📝)를 붙인다.
 *  뒤에 같은 글을 줄별로 그린 «거울» 이 깔리고(줄 강조 · 메모 색 · 물결 밑줄), 그 위에 투명한 textarea 가 겹친다.
 *  거울이 줄 높이를 정하니 줄이 꺾여도 표시가 그 줄 옆에 붙고, 입력란은 글만큼 자라 스크롤이 한 겹만 남는다.
 */
export const PatternField = forwardRef<HTMLTextAreaElement, Props>(function PatternField(
  { value, onChange, marks, curLine, onCursor, onWarnHelp, placeholder },
  ref,
) {
  const lines = value.split('\n');
  const [open, setOpen] = useState<number | null>(null);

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

  return (
    <div className={styles.field}>
      <div className={styles.rows} aria-hidden={false}>
        {lines.map((line, i) => {
          const m = marks[i];
          const bad = m && (m.status === 'error' || m.status === 'warn');
          return (
            <div key={i} className={styles.row} data-cur={curLine === i || undefined} data-line={i}>
              <div className={styles.gutter} data-status={m?.status}>
                <Gutter mark={m} onOpen={() => setOpen(open === i ? null : i)} />
              </div>
              <div className={styles.mirror} data-memo={m?.kind === 'memo' || undefined} data-bad={bad ? m.status : undefined}>
                {line.length ? <span>{line}</span> : '​'}
              </div>
              {open === i && m && (
                <div className={styles.pop} data-status={m.status} role="dialog" aria-label={`${m.label ?? `${i + 1}번째 줄`} 확인`}>
                  <b>{m.label ?? `${i + 1}번째 줄`}</b>
                  {m.messages.map((msg) => (
                    <p key={msg}>{msg}</p>
                  ))}
                  <button
                    type="button"
                    className={styles.popLink}
                    onClick={() => {
                      setOpen(null);
                      onWarnHelp();
                    }}
                  >
                    경고 뜻 보기 ›
                  </button>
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
        spellCheck={false}
        aria-label="서술형 도안"
        onChange={(e) => {
          onChange(e.target.value);
          onCursor(e.currentTarget);
        }}
        onSelect={cursor}
        onFocus={cursor}
        onBlur={() => onCursor(null)}
      />
    </div>
  );
});

function Gutter({ mark, onOpen }: { mark?: LineMark; onOpen: () => void }) {
  if (!mark) return null;
  if (mark.kind === 'start') return <span className={styles.gDim}>시작</span>;
  if (mark.kind === 'memo') return <span aria-label="메모">📝</span>;
  if (mark.kind === 'none') return null;
  const bad = mark.status === 'error' || mark.status === 'warn';
  const body = (
    <>
      {mark.label && <span className={styles.gLabel}>{mark.label}</span>}
      {mark.count != null && <span className={styles.gCount}>{mark.count}</span>}
      <span className={styles.gIcon}>{bad ? '⚠' : '✓'}</span>
    </>
  );
  if (!bad) return <span className={styles.gOk}>{body}</span>;
  return (
    <button type="button" className={styles.gBtn} onClick={onOpen} data-tip="까닭 보기">
      {body}
    </button>
  );
}
