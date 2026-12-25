import type { ChartLayout, RoundLayout } from './layout/types';
import type { Part, RowMoves } from './types';

// 도식에서 끌어 옮긴 자리 — 그림의 자리만 바꾸고 도안 글 · 콧수는 건드리지 않는다.
//  단마다 «옮길 때의 코 수 · 모양» 을 함께 적어 두고, 지금과 다르면 그 단만 원래 자리에 그린다.
//  키: 코 순서(0부터) · 't' 기둥 사슬 · 'p' 마무리 빼뜨기 · 'n' 단 번호

/** [가로, 세로, 기울기(도)] */
export type Move = [number, number, number];
export type MoveKey = string;
export type MoveMode = 'one' | 'near' | 'row';

type Shaped = Pick<Part, 'shape' | 'join' | 'flatDir'>;

/** 옮긴 자리가 통하는 모양 — 모양 · 마무리 · 뜨는 방향을 바꾸면 자리도 달라진다 */
export function moveKind(part: Shaped): string {
  return part.shape === 'flat' ? `flat-${part.flatDir ?? 'turn'}` : `${part.shape}-${part.join}`;
}

/** 지금 그림에 쓸 수 있는 그 단의 옮긴 자리 (코 수나 모양이 달라졌으면 없음) */
export function rowMoves(moves: Part['moves'], r: number, count: number, kind: string): Record<MoveKey, Move> | null {
  const row = moves?.[r];
  return row && row.n === count && row.k === kind ? row.s : null;
}

/** 옆 코가 따라오는 정도 — 끈 코 1, 멀어질수록 둥글게 줄어 width+1 번째에서 0 */
export function followWeight(distance: number, width: number): number {
  return distance > width ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * distance) / (width + 1));
}

/** 끈 것과 함께 움직이는 것들의 몫 (키 → 0..1). closed: 처음 코와 끝 코가 이어진 단 */
export function moveShares(round: RoundLayout, key: MoveKey, mode: MoveMode, width: number, closed: boolean): Record<MoveKey, number> {
  if (mode === 'row') return Object.fromEntries([...round.stitches.map((st) => [String(st.s), 1]), ['t', 1], ['p', 1], ['n', 1]]);
  const at = round.stitches.findIndex((st) => String(st.s) === key);
  if (mode === 'one' || at < 0) return { [key]: 1 };
  const total = round.stitches.length;
  const out: Record<MoveKey, number> = {};
  round.stitches.forEach((st, i) => {
    const d = Math.abs(i - at);
    const w = followWeight(closed ? Math.min(d, total - d) : d, width);
    if (w > 0.001) out[String(st.s)] = w;
  });
  return out;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
/** 기울기는 -180 ~ 180 */
const turn = (v: number) => round1(((((v + 180) % 360) + 360) % 360) - 180);

/** 한 단에 옮긴 만큼을 더한다. 원래 자리로 돌아온 것은 지우고, 남은 것이 없으면 undefined */
export function addMoves(moves: Part['moves'], r: number, count: number, kind: string, deltas: Record<MoveKey, Move>): Part['moves'] {
  const s: Record<MoveKey, Move> = { ...(rowMoves(moves, r, count, kind) ?? {}) };
  for (const [key, d] of Object.entries(deltas)) {
    const cur = s[key] ?? [0, 0, 0];
    const next: Move = [round1(cur[0] + d[0]), round1(cur[1] + d[1]), turn(cur[2] + d[2])];
    if (next.some((v) => v !== 0)) s[key] = next;
    else delete s[key];
  }
  return withRow(moves, r, Object.keys(s).length ? { n: count, k: kind, s } : null);
}

/** 한 단에서 고른 것들만 원래 자리로 */
export function clearMoves(moves: Part['moves'], r: number, keys: MoveKey[]): Part['moves'] {
  const row = moves?.[r];
  if (!row) return moves;
  const s = Object.fromEntries(Object.entries(row.s).filter(([k]) => !keys.includes(k)));
  return withRow(moves, r, Object.keys(s).length ? { ...row, s } : null);
}

function withRow(moves: Part['moves'], r: number, row: RowMoves | null): Part['moves'] {
  const next = { ...(moves ?? {}) };
  if (row) next[r] = row;
  else delete next[r];
  return Object.keys(next).length ? next : undefined;
}

/** 배치한 도식에 옮긴 자리를 얹는다. counts: 단마다 코 수 (parsed.rounds 순서) */
export function applyMoves(layout: ChartLayout, moves: Part['moves'], counts: number[], kind: string): ChartLayout {
  const rows = layout.rounds.map((rd) => rowMoves(moves, rd.r, counts[rd.r], kind));
  if (rows.every((m) => !m)) return layout;
  const flat = kind.startsWith('flat');
  const pts: [number, number, number][] = [];
  const rounds = layout.rounds.map((rd, i): RoundLayout => {
    // 평면은 단 사이 점선이 곧은 줄이라, 옮긴 단의 위아래 점선은 기호를 가로지른다 — 그리지 않는다
    const guide = flat && (rows[i] || rows[i + 1]) ? '' : rd.guide;
    const m = rows[i];
    if (!m) return guide === rd.guide ? rd : { ...rd, guide };
    const of = (key: MoveKey): Move => m[key] ?? [0, 0, 0];
    const stitches = rd.stitches.map((st) => {
      const [dx, dy, dr] = of(String(st.s));
      if (!dx && !dy && !dr) return st;
      pts.push([st.x + dx, st.y + dy, Math.max(st.h, st.spread) / 2 + 4]);
      return { ...st, x: st.x + dx, y: st.y + dy, rot: st.rot + dr };
    });
    const [tx, ty] = of('t');
    const [px, py] = of('p');
    const [nx, ny] = of('n');
    const chain = <T extends { x: number; y: number }>(c: T): T => ({ ...c, x: c.x + tx, y: c.y + ty });
    const turning = rd.turning.map(chain);
    const slip = rd.slip && { x: rd.slip.x + px, y: rd.slip.y + py };
    const label = { ...rd.label, x: rd.label.x + nx, y: rd.label.y + ny };
    if (tx || ty) turning.forEach((c) => pts.push([c.x, c.y, 8]));
    if (slip && (px || py)) pts.push([slip.x, slip.y, 6]);
    if (nx || ny) pts.push([label.x, label.y, 24]);
    // 코 사이 끼워넣기 자리는 양옆 코가 옮겨진 만큼의 가운데
    const inserts = rd.inserts.map((ins) => {
      const a = m[String(ins.after)] ?? m[String(ins.after + 1)];
      const b = m[String(ins.after + 1)] ?? a;
      return a && b ? { ...ins, x: ins.x + (a[0] + b[0]) / 2, y: ins.y + (a[1] + b[1]) / 2 } : ins;
    });
    return {
      ...rd,
      guide,
      stitches,
      turning,
      slip,
      label,
      inserts,
      ...(rd.moves ? { moves: rd.moves.map(chain) } : {}),
      ...(rd.seamHandle ? { seamHandle: { ...rd.seamHandle, x: rd.seamHandle.x + tx, y0: rd.seamHandle.y0 + ty, y1: rd.seamHandle.y1 + ty } } : {}),
    };
  });
  // 평면: 맨 윗단을 올리면 「+ 새 단 추가」 칸도 그만큼 올라간다
  const top = flat ? rows[rows.length - 1] : null;
  const lift = top ? Math.min(0, ...rounds[rounds.length - 1].stitches.map((st) => top[String(st.s)]?.[1] ?? 0)) : 0;
  // 옮긴 것이 도식 밖으로 나가면 그만큼 넓힌다
  const [vx, vy, vw, vh] = layout.viewBox;
  let [x0, y0, x1, y1] = [vx, vy, vx + vw, vy + vh];
  y0 += lift;
  for (const [x, y, pad] of pts) {
    x0 = Math.min(x0, x - pad - 6);
    y0 = Math.min(y0, y - pad - 6);
    x1 = Math.max(x1, x + pad + 6);
    y1 = Math.max(y1, y + pad + 6);
  }
  return { ...layout, rounds, viewBox: [x0, y0, x1 - x0, y1 - y0], ...(lift ? { newRound: { ...layout.newRound, dy: lift } } : {}) };
}

/** 줄 맞춤이 달라붙는 거리 (도식 좌표) */
const SNAP = 2.5;

export interface Snapped {
  dx: number;
  dy: number;
  /** 맞은 세로줄 x · 가로줄 y (안내선) */
  x?: number;
  y?: number;
}

/** 끄는 것을 같은 단 · 위아래 단의 (함께 움직이지 않는) 코나 원래 자리와 가로 · 세로로 맞춘다 */
export function snapMove(layout: ChartLayout, r: number, from: { x: number; y: number }, shares: Record<MoveKey, number>, dx: number, dy: number): Snapped {
  const at = layout.rounds.findIndex((rd) => rd.r === r);
  const still = layout.rounds
    .slice(Math.max(0, at - 1), at + 2)
    .flatMap((rd) => rd.stitches.filter((st) => rd.r !== r || !shares[String(st.s)]));
  const pull = (to: number, own: number, all: number[]) => {
    let best: number | undefined;
    for (const v of [own, ...all]) if (Math.abs(v - to) <= SNAP && (best === undefined || Math.abs(v - to) < Math.abs(best - to) - 0.01)) best = v;
    return best;
  };
  const x = pull(from.x + dx, from.x, still.map((st) => st.x));
  const y = pull(from.y + dy, from.y, still.map((st) => st.y));
  return { dx: x === undefined ? dx : x - from.x, dy: y === undefined ? dy : y - from.y, x, y };
}
