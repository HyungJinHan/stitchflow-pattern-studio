import { parsePattern } from './parser';
import { serializeRounds } from './serialize';
import type { ParseContext, ParsedPattern } from './types';

/** 단마다 코의 종류 · 기둥 · 같은 자리까지 — 두 글이 같은 도안인지 견준다 */
function signature(p: ParsedPattern): string {
  return p.rounds
    .map((r) => `${r.number}:${r.tokens.map((t) => `${t.sym}${t.loop ?? ''}${t.standing ? 'S' : ''}${t.same ? '=' : ''}`).join(' ')}`)
    .join('\n');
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
    const next = serializeRounds(rounds, rounds[0].number);
    if (next.length !== 1) continue;
    const candidate = next[0];
    const i = lineNo - 1;
    if (candidate.length >= out[i].trim().length) continue; // 줄어들지 않으면 원문 그대로
    const trial = [...out];
    trial[i] = candidate;
    const re = parsePattern(trial.join('\n'), ctx);
    if (re.warnings.length === 0 && signature(re) === base) out[i] = candidate;
  }
  return out;
}
