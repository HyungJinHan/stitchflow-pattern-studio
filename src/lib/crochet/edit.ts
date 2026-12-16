import { parsePattern } from './parser';
import { serializePattern } from './serialize';
import { nextStitch, SAME_SPOT_WHOLE, STITCHES } from './stitches';
import type { StitchId, StitchToken } from './types';

// 도안 편집 연산 (차트에서 끌어놓기/클릭으로 수정할 때 사용)
// 모두 순수 함수: 텍스트 + 색상 맵을 받아 새 텍스트 + 색상 맵을 돌려준다.

export interface EditState {
  text: string;
  colors: Record<string, string>;
}

type Rounds = { tokens: StitchToken[] }[];

function apply(state: EditState, fn: (rounds: Rounds) => void, colors = state.colors): EditState {
  const parsed = parsePattern(state.text);
  const rounds: Rounds = parsed.rounds.map((r) => ({ tokens: r.tokens.map((t) => ({ ...t })) }));
  fn(rounds);
  const filtered = rounds.filter((r) => r.tokens.length > 0);
  return { text: serializePattern(parsed.start, filtered), colors };
}

/** 같은 단에서 index 이후 색상을 delta 만큼 민다 */
function shiftColors(colors: Record<string, string>, r: number, from: number, delta: number) {
  const next: Record<string, string> = {};
  for (const [key, v] of Object.entries(colors)) {
    const [kr, ks] = key.split('-').map(Number);
    if (kr === r && ks >= from) {
      const ns = ks + delta;
      if (ns >= from && ns >= 0 && !(delta < 0 && ks === from)) next[`${kr}-${ns}`] = v;
    } else next[key] = v;
  }
  return next;
}

export function replaceStitch(state: EditState, r: number, s: number, sym: StitchId, color?: string): EditState {
  const colors = color ? { ...state.colors, [`${r}-${s}`]: color } : state.colors;
  return apply(state, (rounds) => {
    const t = rounds[r]?.tokens[s];
    if (t) {
      // 기둥 자리를 다른 코로 바꾸면 그 단은 더 이상 기둥포함이 아니다
      if (t.sym !== sym) {
        // 같은 자리 코는 기둥과 짝이라, 기둥이 없어지거나 늘리기로 되돌릴 수 없는 코가 되면 보통 코로 둔다
        if (t.standing && rounds[r].tokens[s + 1]?.same) delete rounds[r].tokens[s + 1].same;
        delete t.standing;
        if (t.same && !SAME_SPOT_WHOLE[sym]) delete t.same;
      }
      t.sym = sym;
      if (!STITCHES[sym].counted) delete t.loop;
    }
  }, colors);
}

export function cycleStitch(state: EditState, r: number, s: number, color?: string): EditState {
  const parsed = parsePattern(state.text);
  const cur = parsed.rounds[r]?.tokens[s]?.sym;
  if (!cur) return state;
  const next = nextStitch(cur);
  return replaceStitch(state, r, s, next, color);
}

export function insertStitch(state: EditState, r: number, after: number, sym: StitchId): EditState {
  return apply(
    state,
    (rounds) => rounds[r]?.tokens.splice(after + 1, 0, { sym }),
    shiftColors(state.colors, r, after + 1, 1),
  );
}

export function deleteStitch(state: EditState, r: number, s: number): EditState {
  return apply(state, (rounds) => rounds[r]?.tokens.splice(s, 1), shiftColors(state.colors, r, s, -1));
}

/** 바깥쪽(또는 위쪽)에 새 단 추가: 이전 단 콧수만큼 같은 기호로 채운다 */
export function addRound(state: EditState, sym: StitchId): EditState {
  return apply(state, (rounds) => {
    const prev = rounds[rounds.length - 1];
    const prevCount = prev
      ? prev.tokens.reduce((n, t) => n + (t.sym === 'ch' ? 0 : STITCHES[t.sym].produce), 0)
      : 6;
    const per = Math.max(1, STITCHES[sym].consume);
    const count = Math.max(1, Math.floor(prevCount / per));
    rounds.push({ tokens: Array.from({ length: count }, () => ({ sym })) });
  });
}

export function deleteRound(state: EditState, r: number): EditState {
  const colors: Record<string, string> = {};
  for (const [key, v] of Object.entries(state.colors)) {
    const [kr, ks] = key.split('-').map(Number);
    if (kr < r) colors[key] = v;
    else if (kr > r) colors[`${kr - 1}-${ks}`] = v;
  }
  return apply(state, (rounds) => rounds.splice(r, 1), colors);
}
