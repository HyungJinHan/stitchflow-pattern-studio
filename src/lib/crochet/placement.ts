import type { ChartLayout } from './layout';
import type { CustomId } from './types';

/** 도식에서 이 기호가 그려지는 세로 길이. 단마다 다르면 가운데값, 아직 안 썼으면 null */
export function drawnHeight(layout: Pick<ChartLayout, 'rounds'> | null | undefined, id: CustomId): number | null {
  const hs = (layout?.rounds ?? []).flatMap((r) => r.stitches.filter((s) => s.sym === id).map((s) => s.h)).sort((a, b) => a - b);
  return hs.length ? hs[Math.floor((hs.length - 1) / 2)] : null;
}
