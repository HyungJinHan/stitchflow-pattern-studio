import { STITCHES, consumeOf } from './stitches';
import { RoundedRectTrack, ScaledSquareTrack, rotationFor, type Track } from './track';
import type { FlatDir, JoinMode, LoopMod, ParsedPattern, RepeatInfo, Shape, StitchId, StitchToken } from './types';

// 도안 기호 배치 계산 (렌더러와 분리된 순수 함수)
//
// 핵심 규칙
//  1. 각 코는 자신이 떠 들어가는 이전 단의 코(부모) 쪽에 놓되, 한 단 안에서는 고르게 퍼뜨린다
//     (부모 위치 35% + 고른 배치 65% — 늘리기 줄기에 코가 몰려 겹치지 않게, 12-14 형진님 확인).
//     늘리기(∨)는 부모 1코 위에서 벌어지고, 줄이기(∧)는 부모 2코를 모은다.
//  2. 빼뜨기 마무리(joined) 단은 12시 이음선에 기둥 사슬(○)을 코 높이만큼 세로로 세우고,
//     마지막 코에서 첫 코(기둥 사슬 꼭대기)로 빼뜨기(●)를 연결한다. 둘 다 콧수에는 들어가지 않는다.
//  3. 나선뜨기(spiral)는 기둥 사슬·빼뜨기 없이 달팽이처럼 한 줄로 이어 그린다 (문의 #39, 12-15 형진님 목업 확정).
//     한 바퀴마다 단 두께만큼 바깥으로 벌어지고, 단이 바뀌는 12시 자리에 눈금 + 단 번호, 처음에 시작 표시,
//     마지막 코 뒤에 마무리 빼뜨기(●) 하나를 둔다. 사각 모티브는 예전처럼 동심 고리로 그린다.
//  4. 평면 왕복뜨기는 홀수 단 ← (기둥 사슬 오른쪽), 짝수 단 → (기둥 사슬 왼쪽).
//     편도뜨기는 모든 단 ← (단마다 오른쪽에서 새로 시작, 기둥 사슬 오른쪽).
//     범위 줄(«5~28단»)은 한 단으로 접어 그리고 «5~28» 로 적는다 (문의 #127).
//  5. 사각 모티브는 단 안의 사슬 묶음(모서리 공간)을 꼭짓점에 맞춘다 (12-14 형진님 권장안 확정).
//     «( … ) x 4» 반복이 있으면 한 묶음 = 한 변이고 묶음 안 가장 긴 사슬 묶음이 모서리,
//     반복이 없으면 사슬 묶음이 정확히 4개일 때 그 넷을 모서리로 본다. 그 밖에는 손대지 않는다.

export interface PlacedStitch {
  r: number;
  s: number;
  sym: StitchId;
  loop?: LoopMod;
  x: number;
  y: number;
  rot: number;
  /** 기호 세로 길이 (단 두께) */
  h: number;
  /** 늘리기/줄이기 기호가 벌어지는 폭 */
  spread: number;
  /** 기둥포함 단의 첫 코 — 기둥 사슬 수만큼 세로 사슬로 그린다 */
  standing?: number;
  /** 기둥과 같은 자리에 뜬 코 (늘리기 단의 기둥포함) */
  same?: boolean;
}

export interface PlacedChain {
  x: number;
  y: number;
  rot: number;
}

export interface InsertSlot {
  r: number;
  after: number;
  x: number;
  y: number;
}

export interface RoundLayout {
  r: number;
  number: number;
  /** 평면 도식에서 범위 줄(«5~28단»)을 한 단으로 접어 그렸을 때 — 범위 마지막 단의 순번 · 단 번호 */
  last?: { r: number; number: number };
  stitches: PlacedStitch[];
  turning: PlacedChain[];
  /** 단 마무리 빼뜨기(●) — 기둥 사슬 꼭대기 바로 옆, 12시 이음선에 붙여 그린다 */
  slip: { x: number; y: number } | null;
  marker: PlacedChain | null;
  /** 나선뜨기: 단이 바뀌는 자리 눈금 (12시) */
  tick?: { x1: number; y1: number; x2: number; y2: number };
  inserts: InsertSlot[];
  label: { x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' };
  guide: string;
}

export interface ChartLayout {
  viewBox: [number, number, number, number];
  magicRing: { x: number; y: number; r: number } | null;
  /** 다리 잇기: 두 다리 마지막 단 (점선 원) */
  legs?: { x: number; y: number; r: number; label: string }[];
  foundation: PlacedChain[];
  rounds: RoundLayout[];
  /** 이음선 꺾은선 (SVG polyline points) — 단마다 기둥 사슬 자리를 잇는다 */
  seam: { points: string } | null;
  newRound: { path: string; x: number; y: number };
}

export interface LayoutOptions {
  shape: Shape;
  join: JoinMode;
  /** 평면 뜨는 방향 (없으면 왕복) */
  flatDir?: FlatDir;
}

interface Span {
  a: number;
  b: number;
}

const MIN_SPACING = 15;
/** 빼뜨기(●)와 이음선 사이 거리(px) */
const SLIP_OFFSET = 7;
const CHAIN_STEP = 9;
/** 나선(달팽이) 도식: 첫 코가 매직링에 겹치지 않게 띄우는 거리(px) */
const SPIRAL_START = 10;
/** 원형 도안에서 부모 코 위치를 얼마나 따를지 (0 = 단마다 고르게, 1 = 부모 바로 위) */
const INHERIT_WEIGHT = 0.35;

function thicknessFor(tokens: StitchToken[], turning: number, join: JoinMode): number {
  const maxH = Math.max(1, ...tokens.map((t) => STITCHES[t.sym].height));
  const byStitch = 12 + 9 * maxH;
  const byChains = join === 'joined' ? turning * CHAIN_STEP + 8 : 0;
  return Math.max(byStitch, byChains);
}

function isLastSlip(tokens: StitchToken[], i: number) {
  return tokens[i].sym === 'sl' && i === tokens.length - 1;
}

/** 토큰 가중치로 [lo, hi] 를 나눈다 (부모와 대응이 안 될 때의 대체 배치) */
function evenSpans(tokens: StitchToken[], lo: number, hi: number): Span[] {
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
function inheritSpans(tokens: StitchToken[], parents: Span[], lo: number, hi: number): Span[] {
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
function chainGroups(tokens: StitchToken[], from = 0, to = tokens.length): [number, number][] {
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

/** 사각 모티브에서 꼭짓점에 둘 사슬 묶음 4개 (못 찾으면 null) */
export function cornerGroups(tokens: StitchToken[], repeat?: RepeatInfo): [number, number][] | null {
  if (repeat && repeat.times === 4) {
    const picked: [number, number][] = [];
    for (let k = 0; k < 4; k++) {
      const from = repeat.start + k * repeat.len;
      const groups = chainGroups(tokens, from, from + repeat.len);
      if (!groups.length) {
        picked.length = 0;
        break;
      }
      // 가장 긴 사슬 묶음, 길이가 같으면 뒤의 것 (보통 «… 사슬 2» 로 끝나는 묶음)
      picked.push(groups.reduce((best, g) => (g[1] - g[0] >= best[1] - best[0] ? g : best)));
    }
    if (picked.length === 4) return picked;
  }
  const all = chainGroups(tokens);
  return all.length === 4 ? all : null;
}

/** 정규 좌표 x 를 기준점(from → to)을 지나는 꺾은선으로 옮긴다 */
function warp(x: number, from: number[], to: number[]): number {
  for (let i = 1; i < from.length; i++) {
    if (x <= from[i] || i === from.length - 1) {
      const f0 = from[i - 1];
      const f1 = from[i];
      const t = f1 > f0 ? (x - f0) / (f1 - f0) : 0;
      return to[i - 1] + (to[i] - to[i - 1]) * t;
    }
  }
  return x;
}

/** 이음선이 꼭짓점(corner)인지 변 가운데(side)인지 */
type SquareSeam = 'corner' | 'side';

/**
 * 모서리 사슬 앞뒤에 코가 모두 있으면(예: «(한길긴뜨기 2, 사슬 2, 한길긴뜨기 2) x 4») 단 시작이 변 가운데이고,
 * 사슬로 끝나거나 사슬로 시작하면(예: «(한길긴뜨기 3, 사슬 2) x 4») 단 시작이 꼭짓점 바로 옆이다.
 * 모서리를 찾은 첫 단으로 정하고 모든 단에 같게 쓴다 (이음선이 단마다 움직이지 않게).
 */
function squareSeamOf(parsed: ParsedPattern): SquareSeam {
  for (const round of parsed.rounds) {
    const groups = cornerGroups(round.tokens, round.repeat);
    if (!groups) continue;
    const before = groups[0][0] > 0;
    const after = groups[3][1] < round.tokens.length - 1;
    return before && after ? 'side' : 'corner';
  }
  return 'corner';
}

/**
 * 사슬 묶음의 가운데가 꼭짓점에 오도록 단 안의 코 위치를 늘이고 줄인다.
 * - 이음선이 변 가운데(side)면 꼭짓점은 u = ⅛, ⅜, ⅝, ⅞.
 * - 이음선이 꼭짓점 쪽(corner)이면 꼭짓점은 u = 0(=1), ¼, ½, ¾ 이고, 단 끝(또는 처음)의 사슬 묶음이
 *   이음선 꼭짓점 자체를 맡는다. 이때 단 전체를 rot 만큼 돌려 기둥 사슬이 꼭짓점을 지나
 *   첫 변이 시작하는 자리에 서게 한다 (기둥 사슬과 모서리 사슬이 한 꼭짓점에 몰려 겹치지 않게).
 * 돌려받은 rot 은 단의 모든 위치(코 · 기둥 사슬 · 빼뜨기 · 단 번호)에 더한다.
 */
function pinCorners(norm: Span[], groups: [number, number][], g: number, seam: SquareSeam): { spans: Span[]; rot: number } {
  const centers = groups.map(([i, j]) => (norm[i].a + norm[j].b) / 2);
  const widths = groups.map(([i, j]) => norm[j].b - norm[i].a);
  /** 단 기준(rot 적용 전) u → 정규 좌표 */
  const toNorm = (u: number) => clamp((u - g) / (1 - 2 * g), 0, 1);
  const warpAll = (targets: number[]) => {
    const from = [0, ...centers, 1];
    const to = [0, ...targets, 1];
    return norm.map(({ a, b }) => ({ a: warp(a, from, to), b: warp(b, from, to) }));
  };
  if (seam === 'side') return { spans: warpAll([0.125, 0.375, 0.625, 0.875].map(toNorm)), rot: 0 };

  // (가) 마지막 사슬 묶음이 이음선 꼭짓점: 묶음이 단 끝에 붙고, 단을 앞으로 돌려 그 가운데가 꼭짓점에 오게
  const tEnd = 1 - widths[3] / 2;
  const rotEnd = 1 - (g + tEnd * (1 - 2 * g));
  const endTargets = [0.25, 0.5, 0.75].map((u) => toNorm(u - rotEnd)).concat(tEnd);
  // (나) 첫 사슬 묶음이 이음선 꼭짓점: 묶음이 단 처음에 붙고, 단을 뒤로 돌린다
  const tStart = widths[0] / 2;
  const rotStart = -(g + tStart * (1 - 2 * g));
  const startTargets = [tStart].concat([0.25, 0.5, 0.75].map((u) => toNorm(u - rotStart)));

  const cost = (t: number[]) => t.reduce((n, v, i) => n + Math.abs(v - centers[i]), 0);
  return cost(startTargets) < cost(endTargets) - 1e-9
    ? { spans: warpAll(startTargets), rot: rotStart }
    : { spans: warpAll(endTargets), rot: rotEnd };
}

/**
 * 사각 모티브 모서리 다듬기 (보내 주신 일본식 도안처럼, 12-14 형진님)
 *  - 모서리 사슬은 꼭짓점을 감싸는 아치: 단 바깥쪽 가장자리에서 한 변의 방향에서 다음 변의 방향으로
 *    둥글게 이어 놓고, 사슬 기호는 아치를 따라 눕힌다.
 *  - 꼭짓점 가까운 코는 부채꼴: 코 발은 제자리에 두고 머리를 꼭짓점(대각선) 쪽으로 기울인다.
 *    꼭짓점에 가까울수록 많이(최대 약 35°), 코 간격 2.5개 밖은 그대로.
 */
function shapeSquareCorners(
  stitches: PlacedStitch[],
  spans: Span[],
  groups: [number, number][],
  cornerU: number[],
  ctx: { track: Track; rot: number; dBase: number; dTop: number; pitch: number; per: number },
): void {
  const { track, rot, dBase, dTop, pitch, per } = ctx;
  const thick = dTop - dBase;
  const wrap = (v: number) => ((v % 1) + 1) % 1;
  /** 꼭짓점의 바깥 대각선 방향 */
  const diagAt = (cu: number) => {
    const c = track.at(cu, dBase);
    const len = Math.hypot(c.x, c.y) || 1;
    return { x: c.x / len, y: c.y / len };
  };
  /** 변의 바깥 법선 (모서리 보정 전) */
  const sideNormal = (x: number, y: number) => (Math.abs(x) >= Math.abs(y) ? { x: Math.sign(x), y: 0 } : { x: 0, y: Math.sign(y) });

  const inGroup = new Set<number>();
  for (const [i, j] of groups) for (let k = i; k <= j; k++) inGroup.add(k);

  // 1. 부채꼴
  stitches.forEach((st, s) => {
    if (inGroup.has(s) || st.sym === 'ch') return;
    const uAbs = wrap((spans[s].a + spans[s].b) / 2 + rot);
    let best = Infinity;
    let cu = 0;
    for (const c of cornerU) {
      const dist = Math.min(Math.abs(uAbs - c), 1 - Math.abs(uAbs - c));
      if (dist < best) [best, cu] = [dist, c];
    }
    const distPx = best * per;
    const w = clamp(1 - distPx / (2.5 * pitch), 0, 1) * 0.7;
    if (w <= 0) return;
    const base = track.at(uAbs, dBase + 2);
    const n = sideNormal(base.x, base.y);
    const dg = diagAt(cu);
    const bx = n.x * (1 - w) + dg.x * w;
    const by = n.y * (1 - w) + dg.y * w;
    const len = Math.hypot(bx, by) || 1;
    const dir = { x: bx / len, y: by / len };
    const half = (thick - 4) / 2;
    st.x = base.x + dir.x * half;
    st.y = base.y + dir.y * half;
    st.rot = rotationFor(dir.x, dir.y);
  });

  // 2. 아치: 사슬 묶음마다 꼭짓점 둘레의 원호 위에 놓는다
  for (const [i, j] of groups) {
    const m = j - i + 1;
    const uMid = wrap((spans[i].a + spans[j].b) / 2 + rot);
    let cu = cornerU[0];
    for (const c of cornerU) if (Math.min(Math.abs(uMid - c), 1 - Math.abs(uMid - c)) < Math.min(Math.abs(uMid - cu), 1 - Math.abs(uMid - cu))) cu = c;
    const dg = diagAt(cu);
    // 이 꼭짓점 앞 변(진행 방향으로 먼저 오는 변)과 뒤 변의 법선
    const before = track.at(cu - 0.02, dBase);
    const after = track.at(cu + 0.02, dBase);
    const nA = sideNormal(before.x, before.y);
    const nB = sideNormal(after.x, after.y);
    const aMid = Math.atan2(dg.y, dg.x);
    const angle = (v: { x: number; y: number }) => {
      let d = Math.atan2(v.y, v.x) - aMid;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      return d;
    };
    const dA = angle(nA);
    const dB = angle(nB);
    // 사슬 수에 맞춰 원호 길이를 정하고, 아치 바깥 끝이 단 바깥 가장자리에 닿도록 중심을 잡는다
    const sweep = Math.min(Math.PI / 2, Math.max(Math.PI / 4, (m * Math.PI) / 6));
    const radius = Math.max(6, (m * 9) / sweep);
    const corner = track.at(cu, dTop - 4);
    const cx = corner.x - dg.x * radius;
    const cy = corner.y - dg.y * radius;
    for (let k = 0; k < m; k++) {
      const t = m === 1 ? 0.5 : k / (m - 1);
      const a = aMid + (dA + (dB - dA) * t) * (sweep / (Math.PI / 2));
      const st = stitches[i + k];
      st.x = cx + Math.cos(a) * radius;
      st.y = cy + Math.sin(a) * radius;
      st.rot = rotationFor(Math.cos(a), Math.sin(a));
    }
  }
}

function blendSpans(from: Span[], to: Span[], w: number): Span[] {
  return from.map((f, i) => ({ a: f.a * w + to[i].a * (1 - w), b: f.b * w + to[i].b * (1 - w) }));
}

/** 토큰 구간을 생산 코 수만큼 나눠 다음 단의 부모 구간을 만든다 */
function childSpans(tokens: StitchToken[], spans: Span[]): Span[] {
  const out: Span[] = [];
  tokens.forEach((t, i) => {
    if (t.sym === 'ch' || isLastSlip(tokens, i)) return;
    const n = STITCHES[t.sym].produce;
    const { a, b } = spans[i];
    for (let j = 0; j < n; j++) out.push({ a: a + ((b - a) * j) / n, b: a + ((b - a) * (j + 1)) / n });
  });
  return out;
}

/** 파츠 설정(모양 · 마무리 · 뜨는 방향)대로 배치한다. 화면 · 출력 · 카드 · 새 작품 미리보기가 같이 쓴다 */
export function layoutPart(parsed: ParsedPattern, part: Pick<LayoutOptions, 'shape' | 'join' | 'flatDir'>): ChartLayout {
  return computeLayout(parsed, { shape: part.shape, join: part.join, flatDir: part.flatDir });
}

export function computeLayout(parsed: ParsedPattern, opts: LayoutOptions): ChartLayout {
  return opts.shape === 'flat' ? layoutFlat(parsed, opts.flatDir === 'oneway') : layoutRound(parsed, opts);
}

// ───────────────────────── 원형 / 타원형 / 사각 ─────────────────────────

function layoutRound(parsed: ParsedPattern, opts: LayoutOptions): ChartLayout {
  const { rounds } = parsed;
  const joined = opts.join === 'joined';
  /** 달팽이 도식: 한 단 안에서도 코가 진행할수록 바깥으로 (사각 모티브는 동심 고리 그대로) */
  const spiral = !joined && opts.shape !== 'square';
  const foundationN = parsed.start.type === 'chain' ? parsed.start.chains : 0;

  let track: Track;
  const foundation: PlacedChain[] = [];
  let magicRing: ChartLayout['magicRing'] = null;
  let squareSeam: SquareSeam = 'corner';
  const isJoin = parsed.start.type === 'join';
  let legs: ChartLayout['legs'];

  if (isJoin) {
    // 다리 잇기 (12-14 권장안 B): 두 다리 마지막 단을 사슬로 이은 한 바퀴를 스타디움 모양으로 편다.
    //  - 양 끝 반원 = 각 다리 바깥쪽 절반, 위 · 아래 직선 = 다리 안쪽 절반 + 사이 사슬 한쪽
    //  - 반원 반지름은 실제 다리 둘레에서 (r = 콧수 × 간격 / 2π), 직선은 남은 콧수만큼
    //  - 1단 시작은 오른쪽 다리(첫 다리)와 사슬이 만나는 자리 → 첫 다리 바깥 → 사슬 → 둘째 다리 → 사슬
    const pitch = 16;
    const chainsN = parsed.start.chains;
    const legCounts = parsed.start.join?.legs ?? guessLegs(parsed);
    const avg = (legCounts[0] + legCounts[1]) / 2;
    const rho = (avg * pitch) / (2 * Math.PI);
    const sx = ((legCounts[0] + legCounts[1]) / 4 + chainsN) * pitch / 2;
    track = new RoundedRectTrack(sx + rho, rho, rho, 'bottomRight');
    const names = parsed.start.join?.names ?? ['다리'];
    legs = [
      { x: sx, y: 0, r: rho, label: `① ${names[0]} ${legCounts[0]}코` },
      { x: -sx, y: 0, r: rho, label: `② ${names[names.length - 1]} ${legCounts[1]}코` },
    ];
    // 사이 사슬: 두 다리 안쪽 가장자리 사이 한가운데, 둘째 다리 → 첫 다리 쪽으로
    const gapW = Math.max(0, 2 * (sx - rho));
    const step = chainsN > 0 ? Math.min(13, gapW / chainsN) : 0;
    for (let i = 0; i < chainsN; i++) foundation.push({ x: (i - (chainsN - 1) / 2) * step, y: 0, rot: 0 });
  } else if (opts.shape === 'oval' && foundationN > 0) {
    const gap = 13;
    const half = Math.max(0, ((foundationN - 1) * gap) / 2);
    const rho = 7;
    track = new RoundedRectTrack(half + rho, rho, rho, 'topRight');
    // 기초 사슬: 오른쪽(바늘 쪽)에서 왼쪽으로
    for (let i = 0; i < foundationN; i++) foundation.push({ x: half - i * gap, y: 0, rot: 0 });
  } else if (opts.shape === 'square') {
    squareSeam = squareSeamOf(parsed);
    track = new ScaledSquareTrack(16, squareSeam === 'side' ? 0 : -1 / 8);
    if (parsed.start.type !== 'chain') magicRing = { x: 0, y: 0, r: 9 };
  } else {
    track = new RoundedRectTrack(13, 13, 13, 'topCenter');
    if (parsed.start.type === 'chain' && foundationN > 0) {
      // 사슬 고리로 시작하는 원형: 사슬을 작은 원으로 그린다
      for (let i = 0; i < foundationN; i++) {
        const a = -Math.PI / 2 - (2 * Math.PI * i) / foundationN;
        foundation.push({ x: Math.cos(a) * 8, y: Math.sin(a) * 8, rot: (a * 180) / Math.PI + 90 });
      }
    } else {
      magicRing = { x: 0, y: 0, r: 9 };
    }
  }

  const out: RoundLayout[] = [];
  let dBase = spiral ? SPIRAL_START : 0;
  let parents: Span[] = [];
  /** 이음선이 지나는 점: 안쪽 시작점 + 단마다 기둥 사슬 아래 · 위 */
  /** 사각 모티브: 모서리를 맞추느라 돌린 양 — 모서리가 없는 단은 아래 단 것을 물려받아 코 · 이음선이 아래 단과 어긋나지 않게 */
  let lastRot = 0;
  const seamPts: { x: number; y: number }[] = [isJoin ? track.at(0, -4) : { x: 0, y: -track.hh + 4 }];

  rounds.forEach((round, r) => {
    const tokens = round.tokens;
    const turning = joined ? round.turningChains : 0;
    let thick = thicknessFor(tokens, turning, opts.join);
    // 기둥포함 단: 첫 코(기둥)는 기둥 사슬처럼 12시 이음선 자리에 세우고, 나머지 코만 고르게 놓는다 (문의 #75)
    const standing = !!tokens[0]?.standing && tokens.length > 1;
    // 코가 많으면 바깥으로 밀어서 간격 확보
    const n = Math.max(1, tokens.length - (standing ? 1 : 0));
    while (track.perimeterAt(dBase + thick / 2) < n * MIN_SPACING + (joined ? 2 * MIN_SPACING : 0)) thick += 4;
    const dTop = dBase + thick;
    const dMid = dBase + thick / 2;

    // 코 위치는 0~1 정규 좌표로 계산하고(부모 상속도 이 좌표로), 단마다 이음선 여백 g 만 따로 적용한다.
    // 예전엔 여백까지 비율로 물려받아 바깥 단으로 갈수록 기둥 사슬 옆 빈 공간이 커졌다 (이슈 #7)
    // 부모 위치를 그대로 물려받으면 늘리기 줄기 쪽에 코가 몰리고 사이가 비므로, 고르게 나눈 위치와 섞는다
    const even = evenSpans(tokens, 0, 1);
    let norm = r === 0 ? even : blendSpans(inheritSpans(tokens, parents, 0, 1), even, INHERIT_WEIGHT);
    if (standing) {
      // 기둥은 너비 0 (이음선 위), 나머지 코를 0~1 로 다시 펼친다 — 다음 단 기둥도 이 자리를 물려받는다
      const lo = Math.min(norm[1].a, norm[1].b);
      const k = 1 / Math.max(1e-6, 1 - lo);
      norm = norm.map((sp, i) => (i === 0 ? { a: 0, b: 0 } : { a: (sp.a - lo) * k, b: (sp.b - lo) * k }));
    }
    const per = track.perimeterAt(dMid);
    // 기둥 사슬이 코 한 자리를 차지하는 것처럼: 이음선 ~ 첫/마지막 코 중심 = 코 간격 1개
    // 달팽이도 12시 눈금 양옆은 코 간격 1개만 — 예전엔 0.75배씩 더 벌려 코가 눈금에서 떨어져 보였다.
    // 단 번호가 코에 닿으면 nudgeLabels 가 빈 자리로 옮긴다
    const pitch = per / (n + (joined || spiral ? 1 : 0.3));
    const gapPx = joined ? Math.max(8, pitch / 2) : spiral ? Math.max(10, pitch / 2) : pitch * 0.15;
    const g = Math.min(0.2, gapPx / per);
    /** 단을 트랙 위에서 돌리는 양 (사각 모티브 모서리 맞춤에서만 0 이 아니다) */
    let rot = lastRot;
    const corners = opts.shape === 'square' && !isJoin ? cornerGroups(tokens, round.repeat) : null;
    if (corners) ({ spans: norm, rot } = pinCorners(norm, corners, g, squareSeam));
    lastRot = rot;
    const at = (u: number, d: number) => track.at(u + rot, d);
    /** 코 줄이 지나는 깊이 — 동심 고리는 단 가운데, 달팽이는 단 시작(dBase)에서 끝(dTop)까지 고르게 벌어진다 */
    const lane = (u: number) => (spiral ? dBase + thick * u : dMid);
    const spans = norm.map(({ a, b }) => ({ a: g + a * (1 - 2 * g), b: g + b * (1 - 2 * g) }));

    const stitches: PlacedStitch[] = tokens.map((t, s) => {
      const { a, b } = spans[s];
      const u = standing && s === 0 ? 0 : (a + b) / 2;
      const p = at(u, lane(u));
      const spanPx = Math.abs(b - a) * track.perimeterAt(STITCHES[t.sym].consume > 1 ? dBase : dTop);
      return {
        r,
        s,
        sym: t.sym,
        loop: t.loop,
        x: p.x,
        y: p.y,
        rot: rotationFor(p.nx, p.ny),
        h: thick - 6,
        spread: clamp(spanPx * 0.8, 9, 22),
        ...(t.standing ? { standing: Math.max(1, STITCHES[t.sym].height) } : {}),
        ...(t.same ? { same: true } : {}),
      };
    });
    if (corners) {
      const cornerU = (squareSeam === 'side' ? [0.125, 0.375, 0.625, 0.875] : [0, 0.25, 0.5, 0.75]);
      shapeSquareCorners(stitches, spans, corners, cornerU, { track, rot, dBase, dTop, pitch, per });
    }

    // 기둥 사슬 (12시 이음선 위로 세로 정렬)
    const turningChains: PlacedChain[] = [];
    for (let c = 0; c < turning; c++) {
      const d = dBase + (thick * (c + 0.5)) / turning;
      const p = at(0, d);
      turningChains.push({ x: p.x, y: p.y, rot: rotationFor(p.nx, p.ny) + 90 });
    }

    // 빼뜨기: 마지막 코를 첫 코(기둥 사슬 꼭대기)에 잇는 코 — 기둥 사슬 바로 옆(마지막 코 쪽)에 붙인다.
    // 예전처럼 마지막 코와 이음선 사이 가운데에 두면 단이 커질수록 사슬에서 멀어져 보였다 (이슈 #7)
    let slip: RoundLayout['slip'] = null;
    if (joined && tokens.length > 0) {
      const d = dTop - 3;
      const dot = at(1 - SLIP_OFFSET / track.perimeterAt(d), d);
      slip = { x: dot.x, y: dot.y };
    } else if (spiral && tokens.length > 0 && r === rounds.length - 1) {
      // 나선뜨기 끝: 마지막 코 다음 코에 빼뜨기 1코로 마무리
      const u = 1 - g / 2;
      const dot = at(u, lane(u));
      slip = { x: dot.x, y: dot.y };
    }

    let marker: PlacedChain | null = null;
    if (!joined && stitches.length && (!spiral || r === 0)) {
      const u0 = (spans[0].a + spans[0].b) / 2;
      const p = at(u0, spiral ? lane(u0) + thick / 2 + 3 : dTop + 3);
      marker = { x: p.x, y: p.y, rot: rotationFor(p.nx, p.ny) };
    }

    let tick: RoundLayout['tick'];
    if (spiral) {
      const t1 = at(0, dBase - 6);
      const t2 = at(0, dBase + 6);
      tick = { x1: t1.x, y1: t1.y, x2: t2.x, y2: t2.y };
    }

    const inserts: InsertSlot[] = [];
    for (let s = 0; s < tokens.length - 1; s++) {
      const u = (spans[s].b + spans[s + 1].a) / 2;
      const p = at(u, lane(u));
      inserts.push({ r, after: s, x: p.x, y: p.y });
    }

    seamPts.push(at(0, dBase), at(0, dTop + (r === rounds.length - 1 ? 6 : 0)));

    // 단 번호는 이음선 왼쪽 (오른쪽은 빼뜨기 자리) · 달팽이는 단이 바뀌는 눈금 왼쪽
    const lp = at(0, spiral ? dBase : dTop - 2);
    out.push({
      r,
      number: round.number,
      stitches,
      turning: turningChains,
      slip,
      marker,
      ...(tick ? { tick } : {}),
      inserts,
      label: { x: lp.x - (spiral ? 4 : 10), y: lp.y + 4, text: `${round.number}`, anchor: 'end' },
      guide: spiral ? spiralPath((u) => at(u, lane(u))) : track.path(dTop),
    });

    parents = childSpans(tokens, norm);
    dBase = dTop;
  });

  nudgeLabels(out);

  const dNew = dBase + 24;
  const scale = opts.shape === 'square' && !isJoin ? (track.hw + dNew) / track.hw : 1;
  const halfW = Math.max(track.hw * scale, track.hw + dNew) + 30;
  const halfH = Math.max(track.hh * scale, track.hh + dNew) + 40;

  return {
    viewBox: [-halfW, -halfH, halfW * 2, halfH * 2],
    magicRing,
    ...(legs ? { legs } : {}),
    foundation,
    rounds: out,
    seam:
      opts.join === 'joined' && rounds.length
        ? { points: seamPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') }
        : null,
    newRound: { path: track.path(dNew), x: 0, y: -(halfH - 40) - 8 },
  };
}

/** 달팽이 한 바퀴 안내선 (u = 0 → 1 을 잘게 나눠 잇는다) */
/** 단 번호가 코 기호에 겹치면(코가 촘촘한 타원 · 작은 원) 겹치지 않는 가까운 자리로 조금 옮긴다 */
function nudgeLabels(rounds: RoundLayout[]) {
  const pts = rounds.flatMap((r) => [...r.stitches.map((s) => ({ x: s.x, y: s.y })), ...(r.slip ? [r.slip] : []), ...r.turning]);
  const hits = (x: number, y: number, text: string) => {
    const hw = text.length * 3 + 1; // 글자 반 너비 (10px 굵은 숫자)
    const cx = x - hw; // anchor: end
    const cy = y - 3.5;
    return pts.filter((p) => Math.abs(p.x - cx) < hw + 5 && Math.abs(p.y - cy) < 9.5).length;
  };
  for (const r of rounds) {
    const { x, y, text, anchor } = r.label;
    if (anchor !== 'end' || hits(x, y, text) === 0) continue;
    let best = { x, y, n: hits(x, y, text), d: 0 };
    for (const dy of [0, -3, -6, 3]) {
      for (const dx of [0, -3, -6, -9, -12]) {
        const n = hits(x + dx, y + dy, text);
        const d = Math.hypot(dx, dy);
        if (n < best.n || (n === best.n && d < best.d)) best = { x: x + dx, y: y + dy, n, d };
      }
    }
    r.label = { ...r.label, x: best.x, y: best.y };
  }
}

function spiralPath(point: (u: number) => { x: number; y: number }): string {
  const STEPS = 96;
  let d = '';
  for (let i = 0; i <= STEPS; i++) {
    const p = point(i / STEPS);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  return d;
}

// ───────────────────────── 평면 (왕복 · 편도) ─────────────────────────

function layoutFlat(parsed: ParsedPattern, oneway = false): ChartLayout {
  const { rounds } = parsed;
  const colGap = 19;
  const foundationN = parsed.start.type === 'chain' ? parsed.start.chains : 0;
  const maxCols = Math.max(foundationN, ...rounds.map((r) => r.tokens.length), 4);
  const W = maxCols * colGap;
  const x0 = 0;
  const xAt = (u: number) => x0 + u * W;

  const foundation: PlacedChain[] = [];
  // 기초 사슬 → 부모 구간 (만든 순서: 왼쪽→오른쪽, 1단은 오른쪽부터 되돌아간다)
  let parents: Span[] = [];
  if (foundationN > 0) {
    const fw = foundationN / maxCols;
    const off = (1 - fw) / 2;
    for (let i = 0; i < foundationN; i++) {
      const a = off + (fw * i) / foundationN;
      const b = off + (fw * (i + 1)) / foundationN;
      foundation.push({ x: xAt((a + b) / 2), y: 0, rot: 0 });
      parents.push({ a, b });
    }
  }

  const out: RoundLayout[] = [];
  let yBase = -8;
  rounds.forEach((round, r) => {
    const tokens = round.tokens;
    // 범위 줄의 둘째 단부터는 그리지 않는다 (코 자리만 이어 받는다)
    const hidden = r > 0 && rounds[r - 1].line === round.line;
    let lastR = r;
    while (lastR + 1 < rounds.length && rounds[lastR + 1].line === round.line) lastR++;
    const thick = thicknessFor(tokens, round.turningChains, 'joined');
    const yTop = yBase - thick;
    const yMid = (yBase + yTop) / 2;
    // 1단(홀수 단)은 ← 방향, 편도는 모든 단 ←
    const rightToLeft = oneway || r % 2 === 0;

    // 왕복: 이전 단의 마지막 코부터 되돌아 뜨므로 부모 순서를 뒤집는다
    // 편도: 이전 단과 같은 쪽(오른쪽)부터 새로 뜨므로 순서 그대로 (기초 사슬은 왼쪽부터 만들어 뒤집는다)
    const ordered = oneway && r > 0 ? [...parents] : [...parents].reverse();
    let spans: Span[];
    if (ordered.length) {
      const lo = Math.min(...ordered.map((p) => Math.min(p.a, p.b)));
      const hi = Math.max(...ordered.map((p) => Math.max(p.a, p.b)));
      const dirParents = ordered.map((p) => (rightToLeft ? { a: Math.max(p.a, p.b), b: Math.min(p.a, p.b) } : { a: Math.min(p.a, p.b), b: Math.max(p.a, p.b) }));
      const inherited = inheritSpans(tokens, dirParents, rightToLeft ? hi : lo, rightToLeft ? lo : hi);
      spans = inherited;
    } else {
      spans = rightToLeft ? evenSpans(tokens, 1, 0) : evenSpans(tokens, 0, 1);
    }
    // 진행 방향 정규화: 오른쪽→왼쪽 단은 a > b
    if (rightToLeft) spans = spans.map((s) => (s.a < s.b ? { a: s.b, b: s.a } : s));

    const stitches: PlacedStitch[] = tokens.map((t, s) => {
      const { a, b } = spans[s];
      return {
        r,
        s,
        sym: t.sym,
        loop: t.loop,
        x: xAt((a + b) / 2),
        y: yMid,
        rot: 0,
        h: thick - 6,
        spread: clamp(Math.abs(b - a) * W * 0.8, 9, 22),
        ...(t.standing ? { standing: Math.max(1, STITCHES[t.sym].height) } : {}),
        ...(t.same ? { same: true } : {}),
      };
    });

    if (hidden) {
      parents = childSpans(tokens, spans.map((s) => ({ a: s.a, b: s.b })));
      return;
    }
    const num = lastR > r ? `${round.number}~${rounds[lastR].number}` : `${round.number}`;

    const edgeX = rightToLeft ? W + colGap * 0.9 : -colGap * 0.9;
    const turning: PlacedChain[] = [];
    for (let c = 0; c < round.turningChains; c++) {
      turning.push({ x: edgeX, y: yBase - (thick * (c + 0.5)) / round.turningChains, rot: 90 });
    }

    const inserts: InsertSlot[] = [];
    for (let s = 0; s < tokens.length - 1; s++) {
      inserts.push({ r, after: s, x: xAt((spans[s].b + spans[s + 1].a) / 2), y: yMid });
    }

    out.push({
      r,
      number: round.number,
      ...(lastR > r ? { last: { r: lastR, number: rounds[lastR].number } } : {}),
      stitches,
      turning,
      slip: null,
      marker: null,
      inserts,
      label: {
        x: rightToLeft ? edgeX + 14 : edgeX - 14,
        y: yMid + 4,
        text: rightToLeft ? `← ${num}` : `${num} →`,
        anchor: rightToLeft ? 'start' : 'end',
      },
      guide: `M${-4},${yTop.toFixed(1)} L${(W + 4).toFixed(1)},${yTop.toFixed(1)}`,
    });

    parents = childSpans(tokens, spans.map((s) => ({ a: s.a, b: s.b })));
    yBase = yTop;
  });

  const yNew = yBase - 26;
  const pad = 70;
  return {
    viewBox: [-pad, yNew - 24, W + pad * 2, -yNew + 24 + 30],
    magicRing: null,
    foundation,
    rounds: out,
    seam: null,
    newRound: { path: `M0,${yNew - 12} H${W} V${yNew + 12} H0 Z`, x: W / 2, y: yNew + 4 },
  };
}

/** 다리 파트를 못 찾았을 때: 1단 콧수에서 사슬 양쪽을 빼고 반씩 나눈다 */
function guessLegs(parsed: ParsedPattern): [number, number] {
  const first = parsed.rounds[0];
  const used = first ? first.tokens.reduce((n, t, i) => n + (t.sym === 'ch' || isLastSlip(first.tokens, i) ? 0 : consumeOf(t)), 0) : 0;
  const each = Math.max(6, Math.round((used - parsed.start.chains * 2) / 2));
  return [each, each];
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
