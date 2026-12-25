import { customOf, isCustom } from '../custom';
import type { ChartLayout, PlacedStitch } from './types';

// 넓은 내 기호가 옆 코와 닿으면 도식이 자리를 내준다. 기호 모양은 바꾸지 않는다.

type Pt = [number, number];
/** 이만큼(선 가운데끼리)은 떨어져 있어야 한다 */
const CLEAR = 3.5;

const turn = (pts: Pt[], x: number, y: number, deg: number, sx = 1, sy = 1): Pt[] => {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  return pts.map(([u, v]) => [x + u * sx * c - v * sy * s, y + u * sx * s + v * sy * c]);
};
/** 앱 기호의 뼈대 점 (어림) */
function bones(sym: string, h: number, spread = 12, n = 1): Pt[] {
  const out: Pt[] = [];
  const line = (a: Pt, b: Pt) => { for (let i = 0; i <= 8; i++) out.push([a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8]); };
  if (sym === 'ch') {
    // 세로로 쌓은 사슬 고리 n 개 (StitchGlyph 의 기둥 사슬과 같은 크기)
    const step = h / n;
    for (let c = 0; c < n; c++) for (let i = 0; i < 12; i++) out.push([3.2 * Math.cos((i * Math.PI) / 6), h / 2 - step * (c + 0.5) + Math.min(5.4, step / 2) * Math.sin((i * Math.PI) / 6)]);
    return out;
  }
  if (/^(sl|sk)$/.test(sym)) { line([-3, 0], [3, 0]); return out; }
  if (sym === 'sc') { line([-4.6, -4.6], [4.6, 4.6]); line([4.6, -4.6], [-4.6, 4.6]); return out; }
  const fan = sym === 'shell5' || sym === 'shell_ch' ? 5 : sym === 'pine7' ? 7 : sym === 'dc_v' ? 3 : 0;
  if (fan) {
    // 부채꼴 (StitchGlyph 의 fan 과 같은 각도 · 길이): 바깥 줄기가 옆 코 자리까지 벌어진다
    const half = Math.min(Math.PI / 2.4, (fan - 1) * 0.2);
    const at = (a: number, r = h): Pt => [Math.sin(a) * r, h / 2 - Math.cos(a) * r];
    for (let i = 0; i < fan; i++) {
      const a = -half + (2 * half * i) / (fan - 1);
      line([0, h / 2], at(a));
      const [x, y] = at(a);
      if (sym !== 'pine7') line([x - Math.cos(a) * 2.6, y - Math.sin(a) * 2.6], [x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6]);
    }
    if (sym === 'pine7') for (let i = 0; i <= 16; i++) out.push(at((half + 0.12) * (i / 8 - 1)));
    return out;
  }
  if (/inc/.test(sym)) { for (const d of [-1, 1]) { line([0, h / 2], [(d * spread) / 2, -h / 2]); line([(d * spread) / 2 - 4, -h / 2], [(d * spread) / 2 + 4, -h / 2]); } return out; }
  if (/dec|tog/.test(sym)) { for (const d of [-1, 1]) line([(d * spread) / 2, h / 2], [0, -h / 2]); return out; }
  line([0, -h / 2], [0, h / 2]);
  line([-4.6, -h / 2], [4.6, -h / 2]);
  line([-3.2, 2], [3.2, -2]);
  if (/^[fb]p/.test(sym)) line([sym[0] === 'f' ? 4 : -4, h / 2 - 5], [0, h / 2]);
  return out;
}
export function ink(sym: string, h: number, spread?: number, standing?: number, post?: PlacedStitch['post']): { pts: Pt[]; own: boolean } {
  if (standing) return { pts: bones('ch', h, 12, standing), own: false };
  const s = isCustom(sym) ? customOf(sym) : null;
  if (!isCustom(sym)) return { pts: bones(sym, h, spread), own: false };
  if (!s || s.kind !== 'parts' || !s.parts.length) return { pts: Array.from({ length: 16 }, (_, i) => [8.5 * (h / 18) * Math.cos((i * Math.PI) / 8), 8.5 * (h / 18) * Math.sin((i * Math.PI) / 8)] as Pt), own: true };
  const k = h / 18;
  const main = s.parts.findIndex((p) => p.sym === 'ch');
  return { own: true, pts: s.parts.flatMap((p, i) => turn(bones(p.sym, (p.sym === 'ch' ? 6.5 * Math.max(1, p.n ?? 1) : p.sym === 'sl' || p.sym === 'sk' ? 8 : 18) * k, 12, Math.max(1, p.n ?? 1)), ...(post && i === main ? ([post.x, post.y, post.rot] as const) : ([p.x * k, p.y * k, p.rot] as const)), p.scale * (p.flip ? -1 : 1), p.scale)) };
}
/** 도식 좌표로 옮긴 기호의 뼈대 점 */
export const inkAt = (s: PlacedStitch): Pt[] => turn(ink(s.sym, s.h, s.spread, s.standing, s.post).pts, s.x, s.y, s.rot);
/**
 * 「위아래」로 쌓은 것처럼 한 단보다 긴 내 기호: 줄이지 않고 그 단을 높인다 (다른 코는 앱의 긴 코처럼 단 높이만큼 늘어난다).
 * thick = 높인 단 두께, fit(코, 두께) = 그 코의 그리는 길이 h 와 단 가운데에서 위로 옮길 양 up
 */
export function rowRoom(tokens: { sym: string }[], thick: number): { thick: number; fit: (sym: string, t: number) => { h: number; up: number } } {
  const h = thick - 6;
  const tall = new Map<string, { need: number; up: number }>();
  for (const { sym } of tokens) {
    if (!isCustom(sym) || tall.has(sym)) continue;
    const ys = ink(sym, h).pts.map((p) => p[1]);
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
    // 단 사이 틈(위아래 3)까지는 넘어도 닿지 않는다
    if (Math.max(-top, bottom) - h / 2 > Math.max(2.2, h * 0.05)) tall.set(sym, { need: bottom - top, up: (top + bottom) / 2 });
  }
  return {
    thick: Math.max(thick, ...[...tall.values()].map((t) => t.need + 6)),
    fit: (sym, t) => (tall.has(sym) ? { h, up: tall.get(sym)!.up } : { h: t - 6, up: 0 }),
  };
}
/** 기둥 사슬 고리 하나 */
const CHAIN: Pt[] = Array.from({ length: 12 }, (_, i) => [4.6 * Math.cos((i * Math.PI) / 6), 3.2 * Math.sin((i * Math.PI) / 6)]);

type Item = { key: string; own: boolean; pts: Pt[]; x: number; y: number; rot: number };
const seen = new Map<string, number>();
/** 두 기호의 가장 가까운 거리. 같은 기호가 같은 간격으로 되풀이되므로 한 번 잰 값은 다시 쓴다 */
function near(a: Item, b: Item): number {
  const [u, v] = turn([[b.x - a.x, b.y - a.y]], 0, 0, -a.rot)[0];
  const far = Math.hypot(u, v);
  // 같은 자리에 뜬 코는 자리를 넓혀도 안 떨어진다. 아주 먼 코는 볼 것 없다
  if (far < 1 || far > 240) return Infinity;
  const key = `${a.key}|${b.key}|${u.toFixed(1)},${v.toFixed(1)},${(b.rot - a.rot).toFixed(1)}`;
  const hit = seen.get(key);
  if (hit !== undefined) return hit;
  let min = Infinity;
  const other = turn(b.pts, u, v, b.rot - a.rot);
  for (const p of a.pts) for (const q of other) min = Math.min(min, Math.hypot(p[0] - q[0], p[1] - q[1]));
  // 선이 안 닿아도 옆 코 가운데를 넘어가 엇갈리면 겹친 것으로 본다
  const along = (p: Pt) => (p[0] * u + p[1] * v) / far;
  if (a.pts.some((p) => along(p) > far) || other.some((q) => along(q) < 0)) min = 0;
  seen.set(key, min);
  return min;
}
/** 단마다 내 기호가 옆 코(기둥 사슬 포함)와 가장 가까운 거리. 내 기호가 없으면 무한대 */
export function tightness(L: ChartLayout): number[] {
  return tightSpots(L).map((t) => t.min);
}
/** 단마다 가장 가까운 거리와, 그보다 좁은 자리들 (at = 뒤쪽 코 순서. 이음선 쪽이면 seam) */
export function tightSpots(L: ChartLayout): { min: number; at: number[]; seam: boolean }[] {
  seen.clear();
  const made = new Map<string, { pts: Pt[]; own: boolean }>();
  return L.rounds.map((r) => {
    if (!r.stitches.some((s) => isCustom(s.sym))) return { min: Infinity, at: [], seam: false };
    const g: Item[] = r.stitches.map((s) => {
      const key = `${s.sym},${s.h.toFixed(1)},${s.spread.toFixed(1)},${s.standing ?? 0}${s.post ? `,${r.r}` : ''}`;
      const i = made.get(key) ?? ink(s.sym, s.h, s.spread, s.standing, s.post);
      made.set(key, i);
      return { key, ...i, x: s.x, y: s.y, rot: s.rot };
    });
    const post: Item | null = r.turning.length
      ? { key: `post${r.r}`, own: false, x: 0, y: 0, rot: 0, pts: r.turning.flatMap((c) => turn(CHAIN, c.x, c.y, c.rot)) }
      : null;
    let min = Infinity;
    const at: number[] = [];
    const check = (a: Item, b: Item) => { const d = a.own || b.own ? near(a, b) : Infinity; min = Math.min(min, d); return d; };
    for (let i = 1; i < g.length; i++) if (check(g[i - 1], g[i]) < CLEAR) at.push(i);
    const inner = min;
    min = Infinity;
    if (post) for (const e of [g[0], g[g.length - 1]]) { if (e.own) for (const q of turn(e.pts, e.x, e.y, e.rot)) for (const t of post.pts) min = Math.min(min, Math.hypot(q[0] - t[0], q[1] - t[1])); }
    else if (r.slip && g.length > 2) check(g[g.length - 1], g[0]);
    return { min: Math.min(min, inner), at, seam: min < CLEAR };
  });
}
/** 내 기호가 옆 코와 모두 떨어져 있는지 */
export const roomy = (L: ChartLayout) => tightness(L).every((d) => d >= CLEAR);
/** 도식 전체의 코 간격을 넓힌다 (평면 · 펼친 그림 · 타원). 겹치지 않는 가장 좁은 간격을 찾고, 2.5배까지만 */
export function widen(draw: (scale: number) => ChartLayout): ChartLayout {
  const L = draw(1);
  if (roomy(L)) return L;
  let lo = 1;
  let hi = 2.5;
  let best = draw(hi);
  for (let i = 0; i < 6; i++) {
    const mid = (lo + hi) / 2;
    const M = draw(mid);
    if (roomy(M)) { hi = mid; best = M; } else lo = mid;
  }
  return best;
}
/** 한 단에서 좁은 자리에 떼어 줄 수 있는 몫 (둘레 비율) — 넘으면 단을 바깥으로 민다 */
export const GIVE_MAX = 0.08;
/** 단마다 [코 순서 → 그 코 앞에 더 비울 길이] */
export type Give = Record<number, number>[];
/**
 * 원형: 좁은 자리가 몇 군데뿐이면 그 단의 다른 코들이 조금씩 좁혀 자리를 내준다.
 *  단 전체를 밀면 한 군데 때문에 아래 단과 크게 벌어진다. 그래도 모자라는 단만 pushOut 처럼 민다
 */
export function makeRoom(draw: (push: number[], give: Give) => ChartLayout, perimeter: (L: ChartLayout, r: number) => number): ChartLayout {
  const push: number[] = [];
  const give: Give = [];
  const full = new Set<number>();
  let L = draw(push, give);
  for (let n = 0; n < 60; n++) {
    const spots = tightSpots(L);
    const r = spots.findIndex((t, i) => t.min < CLEAR && (push[i] ?? 0) < 60);
    if (r < 0) break;
    const { at, seam } = spots[r];
    const next = { ...(give[r] ?? {}) };
    for (const i of at) next[i] = (next[i] ?? 0) + 2;
    if (!seam && !full.has(r) && Object.values(next).reduce((a, b) => a + b, 0) <= perimeter(L, r) * GIVE_MAX) give[r] = next;
    else {
      full.add(r);
      delete give[r];
      push[r] = (push[r] ?? 0) + 4;
    }
    L = draw(push, give);
  }
  return L;
}
/** 겹치는 단만 바깥으로 민다 (타원 · 사각) */
export function pushOut(draw: (push: number[]) => ChartLayout): ChartLayout {
  const push: number[] = [];
  let L = draw(push);
  for (let n = 0; n < 24; n++) {
    const tight = tightness(L).map((d, i) => (d < CLEAR && (push[i] ?? 0) < 60 ? i : -1)).filter((i) => i >= 0);
    if (!tight.length) break;
    // 안쪽 단을 밀면 바깥 단도 넓어지므로 가장 안쪽부터
    push[tight[0]] = (push[tight[0]] ?? 0) + 4;
    L = draw(push);
  }
  return L;
}
