import type { LineMark } from '@/lib/crochet/lineMarks';

/** 뜨는 중 모드에서 단 하나의 상태 — 다 뜬 단 · 지금 단 · 남은 단 */
export type KnitState = 'done' | 'cur' | 'todo';

/** 저장된 진행(지금 단 순서)을 지금 도안의 단 수 안으로 (단을 지워 줄었을 수 있다). 단 수와 같으면 모두 다 뜬 것 */
export function clampKnit(progress: number | undefined, rounds: number): number {
  if (rounds <= 0) return 0;
  return Math.min(Math.max(0, Math.floor(progress ?? 0)), rounds);
}

/** 단 범위 [first, last] (parsed.rounds 순서) 가 지금 단 cur 에 대해 어떤 상태인가 — 접어 그린 범위 단은 그 안에 지금 단이 있으면 지금 단 */
export function knitState(first: number, last: number, cur: number): KnitState {
  if (first <= cur && cur <= last) return 'cur';
  return last < cur ? 'done' : 'todo';
}

/** 글 칸 줄마다 상태 — 단이 없는 줄(시작 · 메모)은 바로 앞 단이 다 뜬 단일 때만 다 뜬 줄 */
export function knitLineStates(marks: LineMark[], cur: number): (KnitState | undefined)[] {
  let seen: KnitState | undefined;
  return marks.map((m) => {
    if (!m.rounds.length) return seen === 'done' ? 'done' : undefined;
    const s = knitState(m.rounds[0], m.rounds.at(-1)!, cur);
    seen = s;
    return s;
  });
}

/** 하단 바에 보일 단 글 — «3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)» 에서 앞 단 이름과 끝 콧수를 뗀다 */
export function knitSummary(line: string): string {
  return line.replace(/^[^:：]*[:：]\s*/, '').replace(/\s*[(（]\s*\d+\s*코\s*[)）]\s*$/, '').trim();
}

/** 코 세기 한 걸음 — 0 아래로는 안 가고, 그 단 콧수를 알면 그 위로도 안 간다 */
export function stepStitch(n: number, delta: number, max: number | null): number {
  const v = Math.max(0, n + delta);
  return max != null && max > 0 ? Math.min(v, max) : v;
}

/** 기억해 둔 코 세기 «단:코» — 지금 단과 다르면(단을 넘겼으면) 0부터 */
export function readStitch(raw: string | null, cur: number): number {
  const m = raw?.match(/^(\d+):(\d+)$/);
  return m && Number(m[1]) === cur ? Number(m[2]) : 0;
}
