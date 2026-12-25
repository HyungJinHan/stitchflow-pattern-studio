import { STITCHES } from '../stitches';
import { chainCount, stitchCount } from '../validate';
import { afterBand, bandAt, inFoldedSet, labelRoom } from '../setRepeat';
import type { AroundView, ParsedPattern } from '../types';
import { foldAround } from './aroundFold';
import { rowRoom, widen } from './room';
import { childSpans, clamp, evenSpans, inheritSpans, SLIP_OFFSET, thicknessFor } from './shared';
import type { AroundInfo, ChartLayout, InsertSlot, LayoutOptions, PlacedChain, PlacedStitch, RoundLayout, SetBand, Span } from './types';

// 둘레뜨기(펼친 그림): 빙 둘러 뜬 단(가방 옆면 · 원통)을 세로로 잘라 펼쳐 그린다.
//  - 한 바퀴 = 도식 너비 전체. 오른쪽 끝과 왼쪽 끝은 이어져 있다
//  - 모든 단은 ← 방향. 단 시작 자리(기둥 · 이음선)는 «오른쪽에서 N코째» 로 옮길 수 있다 (start.from · round.from)
//  - 자리는 기초 사슬(없으면 1단) 칸으로 센다: 늘리기 단이 있어도 같은 자리에서 위로 쭉 올라간다
//  - 좌표 v: 오른쪽 끝 0 → 왼쪽으로 늘어 한 바퀴 1. 부모 구간은 이음선 여백을 빼기 전 v 로 물려준다 (원형 도식과 같은 방식)

const frac = (v: number) => v - Math.floor(v);
/** 0~1 로 접고, 1 에 아주 가까우면 0 (오른쪽 끝) */
const wrapV = (v: number) => {
  const f = frac(v);
  return 1 - f < 1e-9 ? 0 : f;
};

/** 도식 x 에 가장 가까운 단 시작 자리 (오른쪽에서 몇 코째). 이음선 x = W·(1 − (k−1)/base) 의 거꾸로.
 *  가운데 생략으로 그렸으면 보이는 칸 경계 가운데 가장 가까운 곳 */
export function fromAtX(x: number, around: Pick<AroundInfo, 'width' | 'base' | 'edges'>): number {
  if (around.edges) {
    let best = 1;
    let dist = Infinity;
    around.edges.forEach((e, b) => {
      if (Number.isNaN(e)) return;
      const d = Math.abs(e - x);
      if (d < dist) [best, dist] = [b + 1, d];
    });
    return best;
  }
  const k = Math.round((1 - x / around.width) * around.base) + 1;
  return clamp(k, 1, around.base);
}

/** 단 시작 자리 k 의 이음선 x (끌 때 미리 보기 선). 오른쪽 끝(1코째)과 접힌 칸은 null */
export function seamXAt(k: number, around: Pick<AroundInfo, 'width' | 'base' | 'edges'>): number | null {
  if (k <= 1) return null;
  if (around.edges) {
    const e = around.edges[k - 1];
    return e == null || Number.isNaN(e) ? null : e;
  }
  return around.width * (1 - (k - 1) / around.base);
}

/** 단 시작 자리 k 에 가장 가까운 «설 수 있는 자리» (한 바퀴로 돈다). stops 가 없으면 그대로 */
export function nearestStop(k: number, stops: number[] | undefined, base: number): number {
  if (!stops?.length) return k;
  let best = stops[0];
  let dist = Infinity;
  for (const s of stops) {
    const d0 = Math.abs(s - k);
    const d = Math.min(d0, base - d0);
    if (d < dist) [best, dist] = [s, d];
  }
  return best;
}

/** 한 줄 그리기 기본값: 한 바퀴가 24코를 넘으면 가운데 생략 */
export const FOLD_AUTO_COLS = 24;
export const FOLD_KEEP = { min: 2, max: 6, auto: 3 } as const;

/** 평면(19)보다 넓게: 칸 사이 이음선에 기둥 사슬이 들어간다 */
const AROUND_GAP = 24;
export function layoutAround(parsed: ParsedPattern, opts: Pick<LayoutOptions, 'aroundView' | 'foldKeep' | 'setView' | 'colors'> = {}): ChartLayout {
  return widen((s) => aroundAt(parsed, opts, AROUND_GAP * s));
}

function aroundAt(parsed: ParsedPattern, opts: Pick<LayoutOptions, 'aroundView' | 'foldKeep' | 'setView' | 'colors'>, colGap: number): ChartLayout {
  const { rounds } = parsed;
  const foundationN = parsed.start.type === 'chain' ? parsed.start.chains : 0;
  const maxCols = Math.max(foundationN, ...rounds.map((r) => r.tokens.length), 4);
  const W = maxCols * colGap;
  const xOfV = (v: number) => W * (1 - frac(v));

  /** 단 시작 자리를 세는 칸 수: 기초 사슬, 없으면 1단 콧수 */
  const baseN = foundationN || Math.max(1, rounds[0] ? childSpans(rounds[0].tokens, evenSpans(rounds[0].tokens, 0, 1)).length : 1);
  const startV = (from: number | undefined) => {
    const k = clamp(Math.round(from ?? 1), 1, baseN);
    return (k - 1) / baseN;
  };

  const foundation: PlacedChain[] = [];
  let parents: Span[] = [];
  for (let i = 0; i < foundationN; i++) {
    foundation.push({ x: xOfV((i + 0.5) / foundationN), y: 0, rot: 0 });
    parents.push({ a: i / foundationN, b: (i + 1) / foundationN });
  }

  const out: RoundLayout[] = [];
  const sets: SetBand[] = [];
  const seamPts: { x: number; y: number }[] = [];
  let yBase = -8;
  /** 단 시작 자리(v): 빼뜨기로 옮기면(«빼뜨기 2코로 이동») 다음 단도 옮긴 자리에서 이어서 시작한다 */
  let curV = startV(parsed.start.from);
  let prevV = curV;
  rounds.forEach((round, r) => {
    const tokens = round.tokens;
    const hidden = !round.set && r > 0 && rounds[r - 1].line === round.line;
    let lastR = r;
    while (!round.set && lastR + 1 < rounds.length && rounds[lastR + 1].line === round.line) lastR++;
    const room = rowRoom(tokens, thicknessFor(tokens, round.turningChains, 'joined'));
    const thick = room.thick;
    const yTop = yBase - thick;
    const yMid = (yBase + yTop) / 2;
    const moveN = r > 0 && round.moveBy ? clamp(round.moveBy, 1, baseN - 1) : 0;
    // 이전 단 코 사이(부모 경계)에만 단을 시작할 수 있다. 이전 단 콧수가 칸 수와 다르면(늘리기 · 줄이기 뒤)
    //  칸 경계가 코 한가운데에 떨어질 수 있으니, 가장 가까운 코 사이로 붙인다 — 안 그러면 기둥이 코 위에 겹친다
    const bounds = parents.map((p) => frac(p.a));
    const onBound = (v: number) => bounds.some((b) => { const d = Math.abs(frac(v) - b); return Math.min(d, 1 - d) < 1e-6; });
    const stops: number[] = [];
    if (bounds.length) for (let k = 1; k <= baseN; k++) if (onBound((k - 1) / baseN)) stops.push(k);
    const snap = (v: number) => {
      if (!bounds.length || onBound(v)) return wrapV(v);
      if (stops.length) return (nearestStop(Math.round(frac(v) * baseN) + 1, stops, baseN) - 1) / baseN;
      let best = bounds[0];
      let dist = Infinity;
      for (const b of bounds) {
        const d0 = Math.abs(frac(v) - b);
        const d = Math.min(d0, 1 - d0);
        if (d < dist) [best, dist] = [b, d];
      }
      return wrapV(best);
    };
    let v0: number;
    if (round.from != null) v0 = snap(startV(round.from));
    else if (moveN) v0 = curV = snap(prevV + moveN / baseN);
    else v0 = snap(curV);
    const kOf = (v: number) => (Math.round(wrapV(v) * baseN) % baseN) + 1;
    const prevFrom = kOf(prevV);
    // 이전 단 코 머리에 뜬 이동 빼뜨기(●): 이전 단 시작 자리부터 ← 로 N코
    const moves: PlacedChain[] = [];
    for (let i = 0; i < moveN; i++) moves.push({ x: xOfV(prevV + (i + 0.5) / baseN), y: yBase - 1, rot: 0 });
    prevV = v0;

    // 부모를 이 단 시작 자리부터 한 바퀴 순서로 돌려 0~1 로 맞춘다
    const rel: Span[] = parents
      .map((p) => {
        const c = (p.a + p.b) / 2;
        const shift = frac(c - v0) - c;
        return { a: p.a + shift, b: p.b + shift };
      })
      .sort((p, q) => p.a - q.a);
    const norm = rel.length ? inheritSpans(tokens, rel, 0, 1) : evenSpans(tokens, 0, 1);

    // 코는 기초 사슬 칸 위에 그대로 선다 (여백 없이). 기둥 사슬은 칸 사이 이음선에 세운다 — 칸 간격을 넓혀 자리를 둔다
    const show = (n: number) => v0 + n;

    const stitches: PlacedStitch[] = tokens.map((t, s) => {
      const { a, b } = norm[s];
      const { h, up } = room.fit(t.sym, thick);
      return {
        r,
        s,
        sym: t.sym,
        loop: t.loop,
        x: xOfV(show((a + b) / 2)),
        y: yMid - up,
        rot: 0,
        h,
        spread: clamp(Math.abs(b - a) * W * 0.8, 9, 22),
        ...(t.standing ? { standing: Math.max(1, STITCHES[t.sym].height) } : {}),
        ...(t.same ? { same: true } : {}),
      };
    });

    // 다음 단이 물려받는 자리: 여백을 빼기 전 v (한 바퀴 기준)
    const nextParents = childSpans(tokens, norm.map((sp) => ({ a: v0 + sp.a, b: v0 + sp.b })), true);
    if (inFoldedSet(round, opts.setView)) {
      parents = nextParents;
      const band = bandAt(rounds, r, yBase, W, W + colGap * 1.3 + 6);
      if (band) {
        sets.push(band);
        yBase = afterBand(band);
      }
      return;
    }
    if (hidden) {
      parents = nextParents;
      return;
    }
    const num = lastR > r ? `${round.number}~${rounds[lastR].number}` : `${round.number}`;

    // 기둥 사슬 · 빼뜨기는 이음선(단 시작 자리)에. 오른쪽 끝에서 시작하면 지금처럼 끝 바깥에 세운다
    const atEdge = v0 === 0;
    const seamX = atEdge ? W + colGap * 0.45 : xOfV(v0);
    const turning: PlacedChain[] = [];
    for (let c = 0; c < round.turningChains; c++) {
      turning.push({ x: seamX, y: yBase - (thick * (c + 0.5)) / round.turningChains, rot: 90 });
    }
    const slip = tokens.length ? { x: seamX + SLIP_OFFSET, y: yTop + 3 } : null;
    seamPts.push({ x: seamX, y: yBase }, { x: seamX, y: yTop });

    const inserts: InsertSlot[] = [];
    for (let s = 0; s < tokens.length - 1; s++) {
      inserts.push({ r, after: s, x: xOfV(show((norm[s].b + norm[s + 1].a) / 2)), y: yMid });
    }

    const edgeX = W + colGap * 1.3;
    const fromNow = kOf(v0);
    out.push({
      r,
      number: round.number,
      ...(lastR > r ? { last: { r: lastR, number: rounds[lastR].number } } : {}),
      stitches,
      turning,
      ...(moves.length ? { moves } : {}),
      slip,
      marker: null,
      inserts,
      label: { x: edgeX + 6, y: yMid + 4, text: `← ${num}`, anchor: 'start' },
      guide: `M${-4},${yTop.toFixed(1)} L${(W + 4).toFixed(1)},${yTop.toFixed(1)}`,
      seamHandle: {
        x: seamX,
        y0: yTop,
        y1: yBase,
        from: fromNow,
        own: round.from != null,
        // 되풀이한 단의 기둥을 끌면 본뜬 단의 줄을 고친다 (되풀이되는 단이 함께 바뀐다)
        line: rounds[round.set?.src ?? r].line,
        // 빼뜨기로 옮긴 단: 끌면 «빼뜨기 N코로 이동» 의 N 을 고친다 (이전 단 시작 자리부터 센다)
        ...(moveN && round.from == null ? { move: { prevFrom } } : {}),
        // 끌기 · ← → 키가 설 수 있는 자리 (모든 칸이면 생략)
        ...(stops.length && stops.length < baseN ? { stops } : {}),
      },
    });

    parents = nextParents;
    yBase = yTop;
  });

  const yNew = yBase - 26;
  const pad = 70;
  const view: AroundView = opts.aroundView ?? (maxCols > FOLD_AUTO_COLS ? 'fold' : 'full');
  const keep = clamp(Math.round(opts.foldKeep ?? FOLD_KEEP.auto), FOLD_KEEP.min, FOLD_KEEP.max);
  const full: ChartLayout = {
    // 간격을 넓히면 단 번호도 바깥으로 밀리므로 그만큼 오른쪽 여백을 더 둔다.
    // 단별로 정한 단이 있으면 단 번호 옆 «↺ 기본 자리로» 단추 자리를 둔다
    viewBox: [-pad, yNew - 24, W + pad * 2 + Math.max(0, colGap - AROUND_GAP) * 1.3 + (rounds.some((r) => r.from != null) ? 140 : labelRoom([...out.map((o) => o.label.text), ...sets.map((b) => `${b.first}~${b.last}`)], pad - AROUND_GAP * 1.3 - 6)), -yNew + 24 + 30],
    magicRing: null,
    foundation,
    rounds: out,
    ...(sets.length ? { sets } : {}),
    seam: seamPts.length ? { points: seamPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') } : null,
    newRound: { path: `M0,${yNew - 12} H${W} V${yNew + 12} H0 Z`, x: W / 2, y: yNew + 4 },
    around: { width: W, base: baseN, from: clamp(Math.round(parsed.start.from ?? 1), 1, baseN), view, keep },
  };
  // 가운데 생략: 단 시작 자리를 기초 사슬 칸으로 셀 때만 (늘리기로 한 바퀴가 넓어지면 칸이 어긋나 모두 그린다)
  if (view !== 'fold' || baseN !== maxCols) return full;
  return foldAround({ layout: full, cols: maxCols, colGap, keep, even: rounds.every((r) => stitchCount(r.tokens) + chainCount(r.tokens) === maxCols), colors: opts.colors }) ?? full;
}
