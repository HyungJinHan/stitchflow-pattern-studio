// 서술형 도안 글의 되돌리기 기록 규칙 — 손으로 친 글자를 몇 글자씩 묶어 한 단계로 만들지 정한다.
// 도식 변경 · 버튼으로 넣은 글과 같은 기록(useEditHistory)에 들어간다.

/** 두 글의 다른 부분: start 부터 removed 글자를 지우고 inserted 를 넣으면 next 가 된다 */
export interface TextChange {
  start: number;
  removed: string;
  inserted: string;
}

export function diffText(prev: string, next: string): TextChange {
  let a = 0;
  const max = Math.min(prev.length, next.length);
  while (a < max && prev[a] === next[a]) a++;
  let b = 0;
  while (b < max - a && prev[prev.length - 1 - b] === next[next.length - 1 - b]) b++;
  return { start: a, removed: prev.slice(a, prev.length - b), inserted: next.slice(a, next.length - b) };
}

/** pos 가 몇 번째 줄인가 (0부터) */
export function lineOfPos(text: string, pos: number): number {
  let n = 0;
  for (let i = 0; i < pos && i < text.length; i++) if (text[i] === '\n') n++;
  return n;
}

/** 손으로 친 글자를 한 단계로 묶는 시간 — 이보다 오래 멈추면 새 단계 */
export const TYPING_GAP_MS = 1000;

/** 지금 묶고 있는 입력 단계 */
export interface TypingGroup {
  partId: string;
  /** 마지막으로 친 때 (ms) */
  at: number;
  /** 바꾼 줄 */
  line: number;
  /** 줄을 바꿔 닫힌 단계 */
  closed: boolean;
}

/**
 * 이번 입력을 앞 단계에 붙일까.
 * 같은 파츠 · 같은 줄에서 1초 안에 이어 친 글자만 붙인다. 줄바꿈이 들어가거나 빠지면 따로 한 단계.
 */
export function canMerge(last: TypingGroup | null, partId: string, change: TextChange, line: number, now: number): boolean {
  if (!last || last.closed) return false;
  if (last.partId !== partId || last.line !== line) return false;
  if (now - last.at > TYPING_GAP_MS) return false;
  return !change.inserted.includes('\n') && !change.removed.includes('\n');
}
