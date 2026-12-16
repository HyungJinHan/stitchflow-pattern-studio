import { isMemoLine } from './parser';
import type { ParseWarning } from './types';
import type { PatternReport, RoundStatus } from './validate';

/**
 * 서술형 도안 입력란 왼쪽 «단 표시줄» — 줄마다 무엇이 적혔고 맞는지
 *  시작 줄 · 단 줄(콧수 ✓ / ⚠) · 메모 줄(📝) · 읽지 못한 줄(⚠) · 빈 줄
 */
export interface LineMark {
  kind: 'start' | 'round' | 'memo' | 'warn' | 'none';
  /** 단 이름 — «3단», 범위면 «7~11단» */
  label?: string;
  /** 그 줄 마지막 단의 콧수 */
  count?: number;
  status?: RoundStatus;
  /** ⚠ 를 누르면 보여 줄 까닭 */
  messages: string[];
  /** 이 줄이 만든 단 (parsed.rounds 순서) */
  rounds: number[];
}

const worse = (a: RoundStatus | undefined, b: RoundStatus): RoundStatus =>
  a === 'error' || b === 'error' ? 'error' : a === 'warn' || b === 'warn' ? 'warn' : 'ok';

export function lineMarks(text: string, roundLines: number[], report: PatternReport, warnings: ParseWarning[]): LineMark[] {
  const lines = text.split('\n');
  const marks: LineMark[] = lines.map((l) => {
    const t = l.trim();
    if (isMemoLine(t)) return { kind: 'memo', messages: [], rounds: [] };
    if (/^시작\s*[:：]/.test(t)) return { kind: 'start', messages: [], rounds: [] };
    return { kind: 'none', messages: [], rounds: [] };
  });

  roundLines.forEach((line, i) => {
    const m = marks[line - 1];
    const r = report.rounds[i];
    if (!m || !r) return;
    m.kind = 'round';
    m.rounds.push(i);
    m.count = r.stitches;
    m.status = worse(m.status, r.status);
    const first = report.rounds[m.rounds[0]].number;
    m.label = m.rounds.length > 1 ? `${first}~${r.number}단` : `${r.number}단`;
    for (const msg of r.messages) if (!m.messages.includes(msg)) m.messages.push(msg);
  });

  for (const w of warnings) {
    const m = marks[w.line - 1];
    if (!m) continue;
    if (m.kind === 'none' || m.kind === 'memo') m.kind = 'warn';
    m.status = worse(m.status, 'warn');
    if (!m.messages.includes(w.msg)) m.messages.push(w.msg);
  }
  return marks;
}

/** 커서 위치(글자 번호) → 줄 번호 (0부터) */
export function lineAt(text: string, pos: number): number {
  let n = 0;
  for (let i = 0; i < pos && i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}
