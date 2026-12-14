'use client';

import { useRef } from 'react';
import type { PatternReport } from '@/lib/crochet/validate';
import type { ParseWarning } from '@/lib/crochet/types';
import styles from './Panel.module.css';

const SNIPPETS = [
  { label: '시작: 매직링', text: '시작: 매직링' },
  { label: '시작: 사슬', text: '시작: 사슬 10코' },
  { label: '짧은뜨기', text: '짧은뜨기 6코' },
  { label: '늘리기 ∨', text: '늘리기 6번' },
  { label: '줄이기 ∧', text: '줄이기 6번' },
  { label: '반복 ( ) x', text: '(짧은뜨기 1, 늘리기 1) x 6' },
  { label: '뒷이랑', text: '뒷이랑 짧은뜨기 18코' },
  { label: '한길긴뜨기', text: '한길긴뜨기 3' },
];

interface Props {
  text: string;
  onChange: (text: string) => void;
  report: PatternReport;
  warnings: ParseWarning[];
  startLabel: string;
}

export function PatternEditor({ text, onChange, report, warnings, startLabel }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const insert = (snippet: string) => {
    const ta = ref.current;
    if (!ta) return;
    const { selectionStart: a, selectionEnd: b, value } = ta;
    const before = value.slice(0, a);
    const sep = before === '' || before.endsWith('\n') ? '' : before.endsWith(' ') ? '' : ', ';
    const next = before + sep + snippet + value.slice(b);
    onChange(next);
    requestAnimationFrame(() => {
      ta.focus();
      const pos = a + sep.length + snippet.length;
      ta.setSelectionRange(pos, pos);
    });
  };

  const errors = report.rounds.filter((r) => r.status !== 'ok');

  return (
    <section className={`${styles.section} ${styles.editor}`}>
      <div className={styles.sectionTitle}>
        <span>서술형 도안</span>
        <span className={styles.badge}>{startLabel}</span>
      </div>
      <textarea
        ref={ref}
        className={styles.textarea}
        value={text}
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        placeholder={'시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)'}
      />
      <div className={styles.chips}>
        {SNIPPETS.map((s) => (
          <button key={s.label} type="button" className={styles.chip} onClick={() => insert(s.text)}>
            + {s.label}
          </button>
        ))}
      </div>

      <div className={styles.report}>
        <div className={`${styles.reportHead} ${report.ok && !errors.length ? styles.ok : errors.some((e) => e.status === 'error') ? styles.err : styles.warn}`}>
          {report.rounds.length === 0
            ? '단이 없습니다'
            : report.ok && !errors.length
              ? `콧수 검증 통과 · ${report.rounds.length}단`
              : `확인 필요 ${errors.length}건`}
        </div>
        <ol className={styles.roundList}>
          {report.rounds.map((r) => (
            <li key={r.number} className={styles[r.status]}>
              <b>{r.number}단</b> {r.stitches}코
              {r.chainSpaces > 0 && <span className={styles.dim}> + 사슬 {r.chainSpaces}</span>}
              {r.messages.map((m) => (
                <div key={m} className={styles.msg}>
                  {m}
                </div>
              ))}
            </li>
          ))}
        </ol>
        {warnings.map((w) => (
          <div key={`${w.line}${w.msg}`} className={`${styles.msg} ${styles.warn}`}>
            {w.line}번째 줄: {w.msg}
          </div>
        ))}
        <p className={styles.hint}>기둥 사슬(○)과 마무리 빼뜨기(●)는 콧수에 포함하지 않습니다.</p>
      </div>
    </section>
  );
}
