import { isMemoLine, SET_BODY_RE } from './parser';
import type { ParseWarning } from './types';
import type { PatternReport, RoundStatus } from './validate';

/**
 * 서술형 도안 입력란 왼쪽 「단 표시줄」 — 줄마다 무엇이 적혔고 맞는지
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

const ROUND_HEAD_RE = /^\s*(?:R|r|라운드\s*)?(\d+)\s*(?:(?:단|열|줄)?\s*[-~–]\s*(\d+))?\s*(?:단|열|줄|R|r)?\s*[:：.)]\s*/;

/** 세트 반복의 본문 (끝에 적은 콧수는 빼고 본다) */
const setBody = (body: string) => SET_BODY_RE.exec(body.replace(/\s*[(（]\s*\d+\s*코\s*[)）]\s*$/, ''));

/**
 * 「+ 다음 단」 — 마지막 단 줄을 본떠 번호만 하나 올린 줄
 *  «6~7단: 한길긴뜨기 59 (60코)» → «8단: 한길긴뜨기 59 (60코)»
 *  단이 없으면 «1단: »
 */
export function nextRoundLine(text: string, roundLines: number[]): string {
  const lastLine = roundLines.at(-1);
  const lines = text.split('\n');
  const src = lastLine ? (lines[lastLine - 1] ?? '') : '';
  const m = ROUND_HEAD_RE.exec(src);
  if (!m) return `${roundLines.length + 1}단: ${src.trim()}`;
  const n = Number(m[2] ?? m[1]) + 1;
  let body = src.slice(m[0].length).trim();
  // 세트 반복 줄이면 마지막에 되풀이한 단의 글을 본뜬다 («4~30단: 1~3단 반복» → 3단 줄)
  let offset = n - 1 - Number(m[1]);
  for (let set = setBody(body), k = 0; set && k < 9; set = setBody(body), k++) {
    const a = Number(set[1]);
    const no = a + (offset % (Number(set[2] ?? a) - a + 1));
    const hit = lines.map((l) => ({ l, h: ROUND_HEAD_RE.exec(l) })).find(({ h }) => h && Number(h[1]) <= no && no <= Number(h[2] ?? h[1]));
    if (!hit?.h) break;
    body = hit.l.slice(hit.h[0].length).trim();
    offset = no - Number(hit.h[1]);
  }
  return body ? `${n}단: ${body}` : `${n}단: `;
}
