import { consumeOf, STITCHES } from '../stitches';
import type { StitchToken } from '../types';
import { isLastSlip, parentNeed } from './shared';
import type { Span } from './types';

// 타원: 손으로 그린 도안처럼 곧은 쪽 코는 아랫단 코 바로 위에 줄 맞춰 세우고, 늘어난 코는 둥근 끝에만 펼친다.
//  - 한 바퀴를 다섯 구역으로 본다: [0] 이음선 ~ 위 곧은 쪽, [1] 위 곧은 쪽, [2] 왼쪽 끝, [3] 아래 곧은 쪽, [4] 오른쪽 끝 ~ 이음선
//  - 곧은 쪽 콧수는 모든 단에서 같다. 줄을 못 맞추는 도안(곧은 쪽에서 늘리기 · 사슬 무늬 등)은 null — 고르게 놓는다

/** 곧은 쪽 코 간격(px) */
export const OVAL_GAP = 20;

export interface OvalRow {
  /** 토큰마다의 구역 (-1: 기둥 자리의 첫 코 · 마무리 빼뜨기) */
  zone: number[];
  /** 구역마다의 콧수 */
  count: number[];
  standing: boolean;
}

const made = (t: StitchToken) => STITCHES[t.sym].produce;
const plain = (t: StitchToken) => consumeOf(t) === 1 && made(t) === 1;

/** 구역 경계(코 순서)대로 토큰을 나눈다. 곧은 쪽에는 1코에 1코짜리만 설 수 있다 */
function assign(tokens: StitchToken[], ends: number[], size: (t: StitchToken) => number, standing: boolean): OvalRow | null {
  const count = [0, 0, 0, 0, 0];
  const zone: number[] = [];
  let p = 0;
  for (const [i, t] of tokens.entries()) {
    if ((standing && i === 0) || isLastSlip(tokens, i)) { zone.push(-1); continue; }
    const n = size(t);
    // 앞 코와 같은 자리에 뜨는 코(0코를 쓴다)는 앞 코의 구역에 둔다
    const at = n === 0 ? p - 1 : p;
    const z = at < 0 ? 0 : ends.findIndex((e) => at < e);
    if (z < 0 || p + n > ends[z] || (z % 2 === 1 && !plain(t))) return null;
    zone.push(z);
    count[z] += Math.max(1, made(t));
    p += n;
  }
  return { zone, count, standing };
}

const sums = (c: number[]) => c.map((_, i) => c.slice(0, i + 1).reduce((a, b) => a + b, 0));
const isStanding = (tokens: StitchToken[]) => !!tokens[0]?.standing || !!STITCHES[tokens[0]?.sym]?.standing;
const odd = (tokens: StitchToken[]) => tokens.length < 4 || tokens.some((t) => t.sym === 'ch' || t.sym === 'sk');

/** 1단: 늘리기 자리를 보고(없으면 기초 사슬 수로) 곧은 쪽을 찾는다 */
export function firstOvalRow(tokens: StitchToken[], chains: number): OvalRow | null {
  if (odd(tokens)) return null;
  const standing = isStanding(tokens);
  const body = tokens.filter((_, i) => !(standing && i === 0) && !isLastSlip(tokens, i));
  const N = body.length;
  if (body.every(plain)) {
    const S = chains - 2;
    const rest = N - 2 * S;
    if (S < 1 || rest < 2) return null;
    return assign(tokens, sums([0, S, Math.ceil(rest / 2), S, Math.floor(rest / 2)]), () => 1, standing);
  }
  // 늘리기가 있으면: 늘리기 없이 이어지는 가장 긴 두 묶음이 곧은 쪽
  const runs: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    if (!plain(body[i])) continue;
    let j = i;
    while (j + 1 < N && plain(body[j + 1])) j++;
    runs.push([i, j + 1]);
    i = j;
  }
  if (runs.length < 2) return null;
  const [p, q] = [...runs].sort((a, b) => b[1] - b[0] - (a[1] - a[0])).slice(0, 2).sort((a, b) => a[0] - b[0]);
  const S = Math.min(p[1] - p[0], q[1] - q[0]);
  // 남는 코는 끝 쪽으로: 앞 묶음은 앞(이음선 쪽)을, 뒤 묶음은 뒤를 떼어 낸다
  if (S > chains || S < chains - 4) return null;
  return assign(tokens, sums([p[1] - S, S, q[0] - p[1], S, N - q[0] - S]), () => 1, standing);
}

/** 2단부터: 아랫단의 구역을 물려받는다 */
export function nextOvalRow(tokens: StitchToken[], prev: OvalRow): OvalRow | null {
  if (odd(tokens)) return null;
  const standing = isStanding(tokens);
  if (standing !== prev.standing) return null;
  const total = prev.count.reduce((a, b) => a + b, 0) + (standing ? 1 : 0);
  let row: OvalRow | null;
  if (parentNeed(tokens) === total) row = assign(tokens, sums(prev.count), consumeOf, standing);
  else {
    // 콧수만 적은 단(«한길긴뜨기 28코»): 늘어난 만큼을 두 끝에 나눈다
    const N = tokens.filter((t, i) => !(standing && i === 0) && !isLastSlip(tokens, i)).length;
    const S = prev.count[1];
    const rest = N - 2 * S;
    if (rest < 2 || !tokens.every((t, i) => plain(t) || isLastSlip(tokens, i))) return null;
    const right = Math.floor(rest / 2);
    const before = Math.round((right * prev.count[0]) / Math.max(1, prev.count[0] + prev.count[4]));
    row = assign(tokens, sums([before, S, rest - right, S, right - before]), () => 1, standing);
  }
  // 이음선이 곧은 쪽 바로 앞이면 그 사이에는 코가 들어갈 자리가 없다 — 기둥 자리에서 늘린 코만 이음선을 둥근 끝 안으로 밀고 들어간다 (ovalSeam)
  return row && !(row.count[0] > 0 && prev.count[0] === 0 && !tokens[1]?.same) ? row : null;
}

/** 이음선이 오른쪽 끝 둥근 부분에서 차지하는 자리 (0 = 위 곧은 쪽 바로 앞) */
export function seamTurn({ count }: OvalRow, post: boolean): number {
  const [o, m] = [count[0], count[4]];
  return o ? (o + (post ? 0.5 : 0)) / (o + m + (post ? 1 : 0)) : 0;
}

/**
 * 모든 단이 함께 쓰는 이음선 자리. 보통은 1단에서 정한다.
 * 1단에는 이음선과 곧은 쪽 사이에 코가 없는데 기둥 자리에서 늘려 다음 단부터 생기면(문의 #293),
 * 그 코들이 설 만큼 이음선을 둥근 끝 안쪽에 세운다
 */
export function ovalSeam(first: OvalRow, later: { tokens: StitchToken[]; moveBy?: number }[], post: boolean): number {
  if (first.count[0] > 0) return seamTurn(first, post);
  let turn = 0;
  let row: OvalRow | null = first;
  for (const r of later) {
    row = r.moveBy ? null : nextOvalRow(r.tokens, row);
    if (!row) break;
    turn = Math.max(turn, seamTurn(row, post));
  }
  // 가장 많이 밀린 단에 다 맞추면 1단 기둥이 옆으로 누워서 조금 덜 민다
  return turn * 0.85;
}

/** 이 단이 둥근 끝에 코를 다 놓으려면 필요한 끝 둘레(px) */
export const arcNeed = ({ count }: OvalRow, post: boolean, min: number) => Math.max(count[2], count[0] + count[4] + (post ? 1 : 0)) * min;

/** 코 자리(이음선 0 → 한 바퀴 1). side: 곧은 쪽 길이, arc: 둥근 끝 하나의 길이, turn: seamTurn, post: 이음선에 기둥이 서는지 */
export function ovalSpans(tokens: StitchToken[], row: OvalRow, side: number, arc: number, turn: number, post: boolean): Span[] {
  const P = 2 * (side + arc);
  const [head, tail] = [turn * arc, (1 - turn) * arc];
  const half = post ? 0.5 : 0;
  const [o, S, m1, , m2] = row.count;
  const gap = side / (S + 1);
  /** 구역마다 [첫 코가 시작하는 자리, 코 하나의 너비] */
  const at: [number, number][] = [
    [o ? (head * half) / (o + half) : 0, head / Math.max(1, o + half)],
    [head + gap / 2, gap],
    [head + side, arc / Math.max(1, m1)],
    [head + side + arc + gap / 2, gap],
    [head + 2 * side + arc, tail / Math.max(1, m2 + half)],
  ];
  const used = [0, 0, 0, 0, 0];
  return tokens.map((t, i) => {
    const z = row.zone[i];
    if (z < 0) return i === 0 ? { a: 0, b: 0 } : { a: 1, b: 1 };
    const n = Math.max(1, made(t));
    const a = at[z][0] + used[z] * at[z][1];
    used[z] += n;
    return { a: a / P, b: (a + n * at[z][1]) / P };
  });
}
