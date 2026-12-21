import { parsePattern, START_RE } from './parser';
import type { JoinMode, Part, ProjectData } from './types';

// 원형 시작 줄과 「단 마무리」 맞추기 (문의 #39, 12-15 형진님 권장안 A)
//
//  - 원형 모양에서는 시작 줄이 단 마무리를 정한다: «시작: 매직링» = 나선뜨기, «시작: 원형뜨기» = 빼뜨기 마무리.
//  - 시작 줄을 고치면 단 마무리가 따라가고, 단 마무리를 고르면 시작 줄을 바꿔 적는다.
//  - 사각 모티브 · 타원 · 평면은 예전처럼 「단 마무리」 칸만 본다 (사각 모티브는 매직링이어도 빼뜨기로 닫는다).

/** 단 마무리별 시작 줄 */
export const RING_START: Record<JoinMode, string> = {
  spiral: '시작: 매직링',
  joined: '시작: 원형뜨기',
};

/** 원형 파츠의 시작 줄이 정한 단 마무리 (정하지 않으면 null) */
export function ringModeOf(part: Pick<Part, 'shape' | 'text'>): JoinMode | null {
  if (part.shape !== 'circle') return null;
  const start = parsePattern(part.text).start;
  return start.type === 'magic' && start.ring ? start.ring : null;
}

/** 시작 줄을 단 마무리에 맞는 줄로 바꿔 적는다 (시작 줄이 없으면 맨 앞에 넣는다) */
export function withRingStart(text: string, mode: JoinMode): string {
  const lines = text.split('\n');
  const i = lines.findIndex((l) => START_RE.test(l));
  if (i >= 0) lines[i] = RING_START[mode];
  else lines.unshift(RING_START[mode]);
  return lines.join('\n');
}

/** 파츠 고치기 — 원형 파츠는 시작 줄과 단 마무리를 서로 맞춘다 */
export function applyPartPatch(part: Part, patch: Partial<Part>): Part {
  const next = { ...part, ...patch };
  const ring = ringModeOf(next);
  if (!ring) return next;
  // 단 마무리만 골랐다 → 시작 줄을 그에 맞게 바꿔 적는다
  if (patch.join && patch.text === undefined && patch.join !== ring) {
    return { ...next, text: withRingStart(next.text, patch.join) };
  }
  // 시작 줄 · 모양을 고쳤다 → 단 마무리가 시작 줄을 따른다
  return next.join === ring ? next : { ...next, join: ring };
}

/**
 * 불러온 작품 맞추기 — 예전에는 «시작: 매직링» 이어도 단 마무리 칸이 따로였다.
 * 둘이 다르면 지금 도안 모양이 그대로 보이도록 시작 줄을 단 마무리에 맞게 바꿔 적는다
 * (예: 매직링 + 빼뜨기로 닫기 → «시작: 원형뜨기»). 바꿀 것이 없으면 같은 객체를 돌려준다.
 */
export function alignRingStarts(data: ProjectData): ProjectData {
  let changed = false;
  const parts = data.parts.map((p) => {
    const ring = ringModeOf(p);
    if (!ring || ring === p.join) return p;
    changed = true;
    return { ...p, text: withRingStart(p.text, p.join) };
  });
  return changed ? { ...data, parts } : data;
}
