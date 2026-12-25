import { applyMoves, moveKind, rowMoves } from '../moves';
import { applyNotes } from '../notes';
import type { ParsedPattern, Part } from '../types';
import { layoutAround } from './around';
import { layoutFlat } from './flat';
import { layoutRound } from './round';
import type { ChartLayout, LayoutOptions } from './types';

export { cornerGroups } from './square';
export { fromAtX, nearestStop, seamXAt } from './around';
export type { AroundInfo, ChartLayout, FoldGap, InsertSlot, LayoutOptions, PlacedChain, PlacedStitch, RoundLayout, SetBand } from './types';

// 도안 기호 배치 계산 (렌더러와 분리된 순수 함수)
// 파일: round.ts 원형 · 타원 · 사각 / flat.ts 평면 / around.ts 평면 둘레뜨기(펼친 그림) / square.ts 사각 모서리 / shared.ts 공통 구간 계산 / types.ts 결과 타입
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
//     세트 반복(«4~30단: 1~3단 반복»)은 물결 띠 하나로 접는다 (setRepeat.ts, 「모두 그리기」면 단마다 그린다).
//     둘레뜨기(펼친 그림)는 빙 둘러 뜬 단을 펼친 것: 모든 단 ←, 왼쪽 끝은 오른쪽 끝으로 이어진다.
//     단 시작(기둥 · 이음선)은 «오른쪽에서 N코째부터» 로 옮기고, 단마다 «2단 (5코째부터):» 로 따로 정할 수 있다 (문의 #127).
//     한 바퀴가 길면 기둥 양옆만 그리고 모든 단에서 똑같은 가운데는 물결로 접는다 (aroundFold.ts, 보기만 바뀜).
//  5. 사각 모티브는 단 안의 사슬 묶음(모서리 공간)을 꼭짓점에 맞춘다 (12-14 형진님 권장안 확정).
//     «( … ) x 4» 반복이 있으면 한 묶음 = 한 변이고 묶음 안 가장 긴 사슬 묶음이 모서리,
//     반복이 없으면 사슬 묶음이 정확히 4개일 때 그 넷을 모서리로 본다. 그 밖에는 손대지 않는다.

/** 파츠 설정(모양 · 마무리 · 뜨는 방향)대로 배치한다. 화면 · 출력 · 카드 · 새 작품 미리보기가 같이 쓴다 */
export function layoutPart(
  parsed: ParsedPattern,
  part: Pick<LayoutOptions, 'shape' | 'join' | 'flatDir' | 'aroundView' | 'foldKeep' | 'setView'> & Pick<Part, 'moves' | 'notes'>,
): ChartLayout {
  const { moves } = part;
  const kind = moveKind(part);
  const counts = parsed.rounds.map((r) => r.tokens.length);
  // 가운데 생략: 끌어 옮긴 코가 접힌 자리에 숨지 않게, 표시해 둔 다른 코로 본다
  let colors: Record<string, string> | undefined;
  if (moves && kind === 'flat-round') {
    colors = {};
    parsed.rounds.forEach((_, r) => {
      for (const s of Object.keys(rowMoves(moves, r, counts[r], kind) ?? {})) colors![`${r}-${s}`] = '*';
    });
  }
  const layout = computeLayout(parsed, { shape: part.shape, join: part.join, flatDir: part.flatDir, aroundView: part.aroundView, foldKeep: part.foldKeep, setView: part.setView, colors });
  return applyNotes(moves ? applyMoves(layout, moves, counts, kind) : layout, part.notes, layout.viewBox);
}

export function computeLayout(parsed: ParsedPattern, opts: LayoutOptions): ChartLayout {
  if (opts.shape !== 'flat') return layoutRound(parsed, opts);
  return opts.flatDir === 'round' ? layoutAround(parsed, opts) : layoutFlat(parsed, opts.flatDir === 'oneway', opts.setView);
}
