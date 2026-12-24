import type { ChartLayout, PlacedStitch } from './layout';
import type { CustomId } from './types';

/** 옆 코 — 기호 자리를 (0, 0), 기호가 선 방향을 위로 놓고 본 자리 */
export interface SideStitch extends Pick<PlacedStitch, 'sym' | 'h' | 'spread' | 'loop' | 'standing'> {
  x: number;
  y: number;
  rot: number;
}

/** 기호 고치기 칸이 도식과 똑같이 보이도록 도식에서 가져온 자리 */
export interface Placement {
  /** 도식에서 그려지는 세로 길이. 아직 안 쓴 기호면 null */
  h: number | null;
  sides: SideStitch[];
  /** 이 도식 마지막 단의 코 간격 (가운데값) */
  gap: number;
}

/** 도식이 없을 때의 코 간격 (평면 도식의 colGap) */
export const DEFAULT_GAP = 19;

const dist = (a: PlacedStitch, b: PlacedStitch) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = <T>(list: T[], by: (v: T) => number): T | undefined => [...list].sort((a, b) => by(a) - by(b))[Math.floor((list.length - 1) / 2)];

/** 도식에서 이 기호가 놓인 자리와 양옆 코. 여러 번 썼으면 간격이 가운데쯤인 자리를 고른다 */
export function placementOf(layout: Pick<ChartLayout, 'rounds'> | null | undefined, id: CustomId): Placement {
  const rounds = layout?.rounds ?? [];
  // 안쪽 단은 좁아서 섞으면 새 기호 자리가 좁게 잡힌다 — 이어서 뜰 마지막 단만 본다
  const gaps = rounds.map((r) => r.stitches.slice(1).map((s, i) => dist(s, r.stitches[i])).filter((d) => d > 6)).filter((g) => g.length);
  const gap = middle(gaps.at(-1) ?? [], (d) => d) ?? DEFAULT_GAP;
  const spots = rounds.flatMap((r) =>
    r.stitches.flatMap((st, i) => (st.sym === id ? [{ st, near: [r.stitches[i - 1], r.stitches[i + 1]].filter((n): n is PlacedStitch => !!n && dist(n, st) > 6) }] : [])),
  );
  const most = Math.max(0, ...spots.map((s) => s.near.length));
  const spot = middle(spots.filter((s) => s.near.length === most), (s) => s.near.reduce((a, n) => a + dist(n, s.st), 0));
  if (!spot) return { h: null, sides: [], gap };
  const { st, near } = spot;
  const a = (-st.rot * Math.PI) / 180;
  const sides = near.map((n) => {
    const dx = n.x - st.x;
    const dy = n.y - st.y;
    return { sym: n.sym, h: n.h, spread: n.spread, loop: n.loop, standing: n.standing, x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a), rot: n.rot - st.rot };
  });
  return { h: st.h, sides, gap };
}
