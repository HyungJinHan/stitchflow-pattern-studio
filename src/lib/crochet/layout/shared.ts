import { consumeOf, STITCHES } from '../stitches';
import type { JoinMode, StitchToken } from '../types';
import type { Span } from './types';

// 원형 · 평면 배치가 같이 쓰는 단 두께 · 코 구간 계산

export const MIN_SPACING = 15;
/** 빼뜨기(●)와 이음선 사이 거리(px) */
export const SLIP_OFFSET = 7;
const CHAIN_STEP = 9;
/** 원형 도안에서 부모 코 위치를 얼마나 따를지 (0 = 단마다 고르게, 1 = 부모 바로 위) */
export const INHERIT_WEIGHT = 0.35;

export function thicknessFor(tokens: StitchToken[], turning: number, join: JoinMode): number {
  const maxH = Math.max(1, ...tokens.map((t) => STITCHES[t.sym].height));
  const byStitch = 12 + 9 * maxH;
  const byChains = join === 'joined' ? turning * CHAIN_STEP + 8 : 0;
  return Math.max(byStitch, byChains);
}

export function isLastSlip(tokens: StitchToken[], i: number) {
  return tokens[i].sym === 'sl' && i === tokens.length - 1;
}

/** 토큰 가중치로 [lo, hi] 를 나눈다 (부모와 대응이 안 될 때의 대체 배치) */
export function evenSpans(tokens: StitchToken[], lo: number, hi: number): Span[] {
  const w = tokens.map((t) => Math.max(1, consumeOf(t)));
  const total = w.reduce((a, b) => a + b, 0) || 1;
  let acc = lo;
  return w.map((wi) => {
    const a = acc;
    acc += ((hi - lo) * wi) / total;
    return { a, b: acc };
  });
}

/** 부모(이전 단에서 생긴 코) 구간을 따라 이번 단 토큰 구간을 잡는다 */
/** 이 단이 부모 자리를 몇 개 쓰는지 (inheritSpans 와 같은 셈: 사슬 · 마무리 빼뜨기는 빼고) */
export function parentNeed(tokens: StitchToken[]): number {
  return tokens.reduce((n, t, i) => n + (t.sym === 'ch' || isLastSlip(tokens, i) ? 0 : consumeOf(t)), 0);
}

export function inheritSpans(tokens: StitchToken[], parents: Span[], lo: number, hi: number): Span[] {
  const consume = tokens.map((t, i) => (t.sym === 'ch' || isLastSlip(tokens, i) ? 0 : consumeOf(t)));
  const need = consume.reduce((a, b) => a + b, 0);
  const hasChains = tokens.some((t) => t.sym === 'ch');
  if (need !== parents.length || hasChains || parents.length === 0) return evenSpans(tokens, lo, hi);
  let k = 0;
  return tokens.map((_, i) => {
    const c = consume[i];
    if (c === 0) {
      const at = k < parents.length ? parents[k].a : parents[parents.length - 1].b;
      return { a: at, b: at };
    }
    const span = { a: parents[k].a, b: parents[k + c - 1].b };
    k += c;
    return span;
  });
}

/** 연속된 사슬 토큰 묶음 [처음, 끝] (끝 포함) */
export function chainGroups(tokens: StitchToken[], from = 0, to = tokens.length): [number, number][] {
  const out: [number, number][] = [];
  for (let i = from; i < to; i++) {
    if (tokens[i].sym !== 'ch') continue;
    let j = i;
    while (j + 1 < to && tokens[j + 1].sym === 'ch') j++;
    out.push([i, j]);
    i = j;
  }
  return out;
}

export function blendSpans(from: Span[], to: Span[], w: number): Span[] {
  return from.map((f, i) => ({ a: f.a * w + to[i].a * (1 - w), b: f.b * w + to[i].b * (1 - w) }));
}

/** 토큰 구간을 생산 코 수만큼 나눠 다음 단의 부모 구간을 만든다 */
export function childSpans(tokens: StitchToken[], spans: Span[]): Span[] {
  const out: Span[] = [];
  tokens.forEach((t, i) => {
    if (t.sym === 'ch' || isLastSlip(tokens, i)) return;
    const n = STITCHES[t.sym].produce;
    const { a, b } = spans[i];
    for (let j = 0; j < n; j++) out.push({ a: a + ((b - a) * j) / n, b: a + ((b - a) * (j + 1)) / n });
  });
  return out;
}

export function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
