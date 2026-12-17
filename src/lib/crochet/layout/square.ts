import { rotationFor, type Track } from '../track';
import type { ParsedPattern, RepeatInfo, StitchToken } from '../types';
import { chainGroups, clamp } from './shared';
import type { PlacedStitch, Span } from './types';

// 사각 모티브: 사슬 묶음(모서리 공간)을 꼭짓점에 맞춘다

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
export type SquareSeam = 'corner' | 'side';

/**
 * 모서리 사슬 앞뒤에 코가 모두 있으면(예: «(한길긴뜨기 2, 사슬 2, 한길긴뜨기 2) x 4») 단 시작이 변 가운데이고,
 * 사슬로 끝나거나 사슬로 시작하면(예: «(한길긴뜨기 3, 사슬 2) x 4») 단 시작이 꼭짓점 바로 옆이다.
 * 모서리를 찾은 첫 단으로 정하고 모든 단에 같게 쓴다 (이음선이 단마다 움직이지 않게).
 */
export function squareSeamOf(parsed: ParsedPattern): SquareSeam {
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
export function pinCorners(norm: Span[], groups: [number, number][], g: number, seam: SquareSeam): { spans: Span[]; rot: number } {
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
export function shapeSquareCorners(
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
