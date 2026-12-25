import type { SetBand } from './layout/types';
import type { AroundView, Round } from './types';

// 세트 반복 «4~30단: 1~3단 반복» — 도식에서 접어 그리는 띠

/** 띠 높이 · 앞뒤 단과의 사이 */
const BAND_H = 24;
const BAND_GAP = 4;

/** 이 단이 접힌 세트 반복에 드는가 — 한 단만 되풀이하는 줄은 접어도 줄지 않아 그대로 그린다 */
export function inFoldedSet(round: Round, view: AroundView | undefined): boolean {
  return !!round.set && view !== 'full' && round.set.last > round.set.first;
}

/** r 이 접힌 줄의 마지막 단이면 띠를 만든다 (아니면 null). y = 앞 단 꼭대기 */
export function bandAt(rounds: Round[], r: number, y: number, w: number, labelX: number): SetBand | null {
  const set = rounds[r].set!;
  if (rounds[r + 1]?.line === rounds[r].line) return null;
  const r0 = r - (set.last - set.first);
  const srcs = rounds.slice(r0, r0 + set.to - set.from + 1).map((x) => x.set!.src);
  return { r0, r1: r, srcs, from: set.from, to: set.to, first: set.first, last: set.last, y0: y - BAND_GAP - BAND_H, y1: y - BAND_GAP, w, labelX };
}

/** 띠 다음 단이 시작하는 높이 */
export const afterBand = (b: SetBand) => b.y0 - BAND_GAP;

/** 접힌 띠 안의 단 r 이 본뜬 단 (순번). 띠에 없으면 null */
export function sourceIn(bands: SetBand[] | undefined, r: number | null): number | null {
  const b = r == null ? undefined : bands?.find((x) => x.r0 <= r && r <= x.r1);
  return b && r != null ? (b.srcs[(r - b.r0) % (b.to - b.from + 1)] ?? null) : null;
}

/** 단 번호 글자가 종이 밖으로 나가지 않게 더 둘 여백. room = 글자가 시작하는 곳부터 종이 끝까지 */
export function labelRoom(texts: string[], room: number): number {
  const longest = Math.max(0, ...texts.map((x) => x.length));
  return Math.max(0, Math.ceil(longest * 6.8 + 6 - room));
}
