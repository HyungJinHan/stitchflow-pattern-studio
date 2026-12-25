import { parsePattern } from './parser';
import { serializeRounds } from './serialize';
import type { ParseContext, ParsedPattern } from './types';

/** 단마다 코의 종류 · 기둥 · 같은 자리까지 — 두 글이 같은 도안인지 견준다 */
function signature(p: ParsedPattern): string {
  return p.rounds
    .map((r) => `${r.number}${r.from != null ? `@${r.from}` : ''}${r.moveBy ? `>${r.moveBy}` : ''}${r.leave ? `<${r.leave}` : ''}:${r.tokens.map((t) => `${t.sym}${t.loop ?? ''}${t.standing ? 'S' : ''}${t.same ? '=' : ''}${t.space ? '@' : ''}`).join(' ')}`)
    .join('\n');
}

/** 단 줄의 항목 수 — «3단: A 1, B 1, (C 1, D 1) x 6» 은 쉼표 3개 → 4 */
function items(line: string): number {
  return (line.slice(line.indexOf(':') + 1).match(/,/g)?.length ?? 0) + 1;
}

/**
 * 인쇄용 «반복 줄여서» — 단 줄을 한 줄씩 반복 묶음으로 다시 적는다.
 * 바꾼 글을 다시 해석해 코의 종류 · 순서가 원문과 똑같을 때만 그 줄을 바꾸고, 아니면 원문 그대로 둔다.
 * 메모 줄 · 시작 줄 · 빈 줄은 손대지 않는다. 원문 글은 바꾸지 않고 줄 목록만 돌려준다.
 */
export function compactLines(text: string, ctx?: ParseContext): string[] {
  const lines = text.split('\n');
  const parsed = parsePattern(text, ctx);
  if (parsed.warnings.length) return lines; // 해석이 덜 된 글은 건드리지 않는다
  const base = signature(parsed);
  const out = [...lines];
  const byLine = new Map<number, typeof parsed.rounds>();
  for (const r of parsed.rounds) byLine.set(r.line, [...(byLine.get(r.line) ?? []), r]);
  for (const [lineNo, rounds] of byLine) {
    if (rounds[0].set) continue; // 세트 반복은 이미 가장 짧은 표기
    const next = serializeRounds(rounds, rounds[0].number);
    if (next.length !== 1) continue;
    const candidate = next[0];
    const i = lineNo - 1;
    // 풀어 쓴 반복을 묶을 때만 — 30% 넘게 줄지 않으면 원문 그대로
    // («1단: 매직링에 짧은뜨기 6코» 처럼 적어 둔 말만 빠지는 줄은 바꾸지 않는다)
    // 항목(쉼표로 나뉜 것)도 2개 넘게 줄어야 — 이름만 짧아지는 줄(«짧은뜨기 늘리기» → «늘리기»)도 그대로
    if (candidate.length > out[i].trim().length * 0.7 || items(candidate) > items(out[i]) - 2) continue;
    const trial = [...out];
    trial[i] = candidate;
    const re = parsePattern(trial.join('\n'), ctx);
    if (re.warnings.length === 0 && signature(re) === base) out[i] = candidate;
  }
  return out;
}

export interface CompactChange {
  /** 바뀌는 줄 (0부터) */
  index: number;
  /** «3단» · «4~5단» */
  label: string;
  before: string;
  after: string;
}

/** 서술형 도안 «반복 줄여 쓰기» 미리보기 — 바뀌는 줄과, 그대로 두는 단 줄 · 메모 줄 수 */
export function compactChanges(text: string, ctx?: ParseContext): { changes: CompactChange[]; keptRounds: string[]; memo: number } {
  const before = text.split('\n');
  const after = compactLines(text, ctx);
  const changes: CompactChange[] = [];
  const keptRounds: string[] = [];
  let memo = 0;
  before.forEach((l, i) => {
    const label = /^\s*(\d+(?:\s*[~\-]\s*\d+)?\s*단)/.exec(l)?.[1]?.replace(/\s+/g, '');
    if (/^\s*(#|\/\/)/.test(l)) memo++;
    else if (after[i] !== l) changes.push({ index: i, label: label ?? `${i + 1}째 줄`, before: l, after: after[i] });
    else if (label) keptRounds.push(label);
  });
  return { changes, keptRounds, memo };
}

/** 두 글이 같은 도안인가 (코의 종류 · 순서 · 기둥 · 같은 자리) — 바꾸기 직전 마지막 확인 */
export function sameStitches(a: string, b: string, ctx?: ParseContext): boolean {
  const pa = parsePattern(a, ctx);
  const pb = parsePattern(b, ctx);
  return pb.warnings.length <= pa.warnings.length && signature(pa) === signature(pb);
}
