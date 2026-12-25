import { foldLoop, parsePattern, ROUND_PREFIX_RE, SET_BODY_RE, START_RE } from './parser';
import { serializePattern, serializeRounds } from './serialize';
import { nextStitch, SAME_SPOT_WHOLE, STITCHES } from './stitches';
import type { ParsedPattern, StitchId, StitchToken } from './types';

/** 꾸밈(뒷이랑 · 앞이랑)을 품은 기호 */
const LOOP_SYMS = new Set<StitchId>(['sc_blo', 'sc_flo']);

// 도안 편집 연산 (차트에서 끌어놓기/클릭으로 수정할 때 사용)
// 모두 순수 함수: 텍스트 + 색상 맵을 받아 새 텍스트 + 색상 맵을 돌려준다.

export interface EditState {
  text: string;
  colors: Record<string, string>;
}

type Rounds = { tokens: StitchToken[]; from?: number; moveBy?: number; leave?: number }[];

const same = (a: StitchToken[], b: StitchToken[]) => JSON.stringify(a) === JSON.stringify(b);

/**
 * 도식에서 고친 내용을 글에 반영한다 — 바뀐 단의 줄만 다시 쓰고 나머지 줄(«#» 메모 · 반복 묶음 · 시작 줄)은 그대로 둔다.
 *  범위 줄(«6~7단») 중 한 단만 바뀌면 그 줄을 단마다 나눠 쓴다. 단이 지워지면 뒤 단 번호를 당긴다.
 *  range=true 면(접어 그린 범위 단을 고칠 때) 바뀐 단을 같은 줄의 모든 단에 똑같이 넣어 범위 줄을 지킨다.
 */
function apply(state: EditState, fn: (rounds: Rounds) => void, colors = state.colors, range = false): EditState {
  const parsed = parsePattern(state.text);
  if (parsed.rounds.length === 0) {
    const rounds: Rounds = [];
    fn(rounds);
    return { text: serializePattern(parsed.start, rounds.filter((r) => r.tokens.length > 0)), colors };
  }
  const before = parsed.rounds.map((r) => r.tokens);
  const rounds: Rounds = parsed.rounds.map((r) => ({ tokens: r.tokens.map((t) => ({ ...t })), ...(r.from != null ? { from: r.from } : {}), ...(r.moveBy ? { moveBy: r.moveBy } : {}), ...(r.leave ? { leave: r.leave } : {}) }));
  fn(rounds);
  if (range) spreadRange(parsed.rounds, before, rounds);
  // 세트 반복이 본뜬 단이 지워지면 되풀이한 단도 함께 지운다
  parsed.rounds.forEach((r, i) => {
    if (r.set && rounds[r.set.src]?.tokens.length === 0) rounds[i].tokens = [];
  });

  // 단마다 새 번호 (지워진 단은 null)
  let n = 0;
  const num = rounds.slice(0, before.length).map((r) => (r.tokens.length > 0 ? ++n : null));

  const lines = state.text.split('\n');
  const out: string[] = [];
  const byLine = new Map<number, number[]>();
  parsed.rounds.forEach((r, i) => byLine.set(r.line, [...(byLine.get(r.line) ?? []), i]));
  lines.forEach((text, k) => {
    const idx = byLine.get(k + 1);
    if (!idx) return void out.push(text);
    const kept = idx.filter((i) => num[i] != null);
    if (kept.length === 0) return;
    if (parsed.rounds[idx[0]].set) return void out.push(setLine(text, parsed, idx, num, (i) => !same(before[i], rounds[i].tokens)));
    const changed = idx.some((i) => num[i] == null || !same(before[i], rounds[i].tokens));
    if (changed) {
      // 바뀐 줄은 남은 단을 이어진 번호끼리 다시 쓴다
      let s = 0;
      while (s < kept.length) {
        let e = s;
        while (e + 1 < kept.length && num[kept[e + 1]] === num[kept[e]]! + 1) e++;
        out.push(...serializeRounds(kept.slice(s, e + 1).map((i) => rounds[i]), num[kept[s]]!));
        s = e + 1;
      }
      return;
    }
    // 그대로인 줄 — 번호만 맞춘다
    const a = num[kept[0]]!;
    const b = num[kept[kept.length - 1]]!;
    const m = ROUND_PREFIX_RE.exec(text);
    const oldA = Number(m?.[1]);
    const oldB = Number(m?.[2] ?? m?.[1]);
    if (!m || (oldA === a && oldB === b)) return void out.push(text);
    out.push(`${a === b ? `${a}단` : `${a}~${b}단`}${m[3] ?? ''}: ${text.slice(m[0].length)}`);
  });

  // 새로 생긴 단은 맨 끝에
  const added = rounds.slice(before.length).filter((r) => r.tokens.length > 0);
  if (added.length) {
    while (out.length && out[out.length - 1].trim() === '') out.pop();
    out.push(...serializeRounds(added, n + 1));
  }
  // 시작 줄 없이 1단에 시작코가 섞여 있던 글은 다시 쓴 1단 앞에 시작 줄을 둔다 (예전처럼)
  if (!lines.some((l) => START_RE.test(l))) {
    const head = serializePattern(parsed.start, []);
    if (head) out.unshift(head);
  }
  return { text: out.join('\n'), colors };
}

/** 세트 반복 줄 — 본뜬 단이 바뀌어도 줄은 그대로 두고, 단이 지워졌으면 번호만 맞춘다 */
function setLine(text: string, parsed: ParsedPattern, idx: number[], num: (number | null)[], changed: (i: number) => boolean): string {
  const set = parsed.rounds[idx[0]].set!;
  const srcs = parsed.rounds.flatMap((r, i) => (i < idx[0] && r.number >= set.from && r.number <= set.to ? [i] : []));
  const [now, from] = [idx, srcs].map((list) => list.flatMap((i) => num[i] ?? []));
  const name = (list: number[]) => (list.length > 1 ? `${list[0]}~${list[list.length - 1]}단` : `${list[0]}단`);
  const kept = now.length === idx.length && now[0] === set.first && from.length === srcs.length && from[0] === set.from;
  const head = ROUND_PREFIX_RE.exec(text);
  const plainBody = !head || SET_BODY_RE.test(text.slice(head[0].length));
  // 끝에 적은 콧수는 본뜬 코가 바뀌면 틀릴 수 있어 뗀다
  if (kept && (plainBody || !srcs.some((i) => changed(parsed.rounds[i].set?.src ?? i)))) return text;
  return `${name(now)}${head?.[3] ?? ''}: ${name(from)} 반복`;
}

/** 세트 반복 단을 고치면 본뜬 단을 고친다 — 되풀이되는 단이 모두 함께 바뀐다 */
function target(state: EditState, r: number, range: boolean): [number, boolean] {
  const set = parsePattern(state.text).rounds[r]?.set;
  return set ? [set.src, true] : [r, range];
}

/** 범위 줄 안에서 바뀐 단(첫 번째)을 그 줄의 모든 단에 복사한다 */
function spreadRange(src: { line: number }[], before: StitchToken[][], rounds: Rounds) {
  const byLine = new Map<number, number[]>();
  src.forEach((r, i) => byLine.set(r.line, [...(byLine.get(r.line) ?? []), i]));
  for (const idx of byLine.values()) {
    if (idx.length < 2) continue;
    const changed = idx.find((i) => !same(before[i], rounds[i].tokens));
    if (changed == null) continue;
    for (const i of idx) if (i !== changed) rounds[i].tokens = rounds[changed].tokens.map((t) => ({ ...t }));
  }
}

/** 같은 단에서 index 이후 색상을 delta 만큼 민다 */
function shiftColors(colors: Record<string, string>, r: number, from: number, delta: number) {
  const next: Record<string, string> = {};
  for (const [key, v] of Object.entries(colors)) {
    const [kr, ks] = key.split('-').map(Number);
    if (kr === r && ks >= from) {
      const ns = ks + delta;
      if (ns >= from && ns >= 0 && !(delta < 0 && ks === from)) next[`${kr}-${ns}`] = v;
    } else next[key] = v;
  }
  return next;
}

export function replaceStitch(state: EditState, r: number, s: number, sym: StitchId, color?: string, range = false): EditState {
  [r, range] = target(state, r, range);
  const colors = color ? { ...state.colors, [`${r}-${s}`]: color } : state.colors;
  return apply(state, (rounds) => {
    const t = rounds[r]?.tokens[s];
    if (t) {
      // 기둥 자리를 다른 코로 바꾸면 그 단은 더 이상 기둥포함이 아니다
      if (t.sym !== sym) {
        // 같은 자리 코는 기둥과 짝이라, 기둥이 없어지거나 늘리기로 되돌릴 수 없는 코가 되면 보통 코로 둔다
        if (t.standing && rounds[r].tokens[s + 1]?.same) delete rounds[r].tokens[s + 1].same;
        delete t.standing;
        if (t.same && !SAME_SPOT_WHOLE[sym]) delete t.same;
        if (t.space && !STITCHES[sym].counted) delete t.space;
      }
      // 뒷이랑 · 앞이랑 짧은뜨기는 꾸밈을 품은 기호라, 바꿀 때 꾸밈을 옮기거나 거둔다 (글로 되돌려도 같은 기호)
      const carried = sym === 'sc' && LOOP_SYMS.has(t.sym) ? undefined : t.sym === 'sc_blo' ? 'back' : t.sym === 'sc_flo' ? 'front' : t.loop;
      const folded = foldLoop(sym, carried);
      t.sym = folded.sym;
      if (folded.loop && STITCHES[folded.sym].counted && !LOOP_SYMS.has(folded.sym)) t.loop = folded.loop;
      else delete t.loop;
    }
  }, colors, range);
}

export function cycleStitch(state: EditState, r: number, s: number, color?: string, range = false): EditState {
  const parsed = parsePattern(state.text);
  const cur = parsed.rounds[r]?.tokens[s]?.sym;
  if (!cur) return state;
  const next = nextStitch(cur);
  return replaceStitch(state, r, s, next, color, range);
}

export function insertStitch(state: EditState, r: number, after: number, sym: StitchId, range = false): EditState {
  [r, range] = target(state, r, range);
  return apply(
    state,
    (rounds) => rounds[r]?.tokens.splice(after + 1, 0, { sym }),
    shiftColors(state.colors, r, after + 1, 1),
    range,
  );
}

export function deleteStitch(state: EditState, r: number, s: number, range = false): EditState {
  [r, range] = target(state, r, range);
  return apply(state, (rounds) => rounds[r]?.tokens.splice(s, 1), shiftColors(state.colors, r, s, -1), range);
}

/** 바깥쪽(또는 위쪽)에 새 단 추가: 이전 단 콧수만큼 같은 기호로 채운다 */
export function addRound(state: EditState, sym: StitchId): EditState {
  return apply(state, (rounds) => {
    const prev = rounds[rounds.length - 1];
    const prevCount = prev
      ? prev.tokens.reduce((n, t) => n + (t.sym === 'ch' ? 0 : STITCHES[t.sym].produce), 0)
      : 6;
    const per = Math.max(1, STITCHES[sym].consume);
    const count = Math.max(1, Math.floor(prevCount / per));
    rounds.push({ tokens: Array.from({ length: count }, () => ({ sym })) });
  });
}

export function deleteRound(state: EditState, r: number): EditState {
  const colors: Record<string, string> = {};
  for (const [key, v] of Object.entries(state.colors)) {
    const [kr, ks] = key.split('-').map(Number);
    if (kr < r) colors[key] = v;
    else if (kr > r) colors[`${kr - 1}-${ks}`] = v;
  }
  return apply(state, (rounds) => void (rounds[r] && (rounds[r].tokens = [])), colors);
}
