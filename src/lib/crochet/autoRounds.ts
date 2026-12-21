import { stitchWord } from './serialize';
import type { StitchId } from './types';

/** 늘림 단 · 줄임 단 자동 만들기 (넣기 › 자동으로 만들기) */
export type AutoKind = 'inc' | 'dec';
export type AutoBase = Extract<StitchId, 'sc' | 'hdc' | 'dc'>;

export interface AutoOptions {
  kind: AutoKind;
  /** 이어서 만들 단의 앞 단 콧수 */
  from: number;
  /** 첫 단 번호 */
  startNo: number;
  /** 한 단에 늘리거나 줄일 코 */
  per: number;
  /** 몇 단 */
  rounds: number;
  base: AutoBase;
  /** 한 단 걸러 늘림 · 줄임 자리를 반 칸 옮긴다 (모서리 없이 둥글게) */
  stagger: boolean;
}

export interface AutoRound {
  no: number;
  /** «N단:» 뒤 본문 (콧수 괄호 빼고) */
  body: string;
  count: number;
  /** 도안에 넣을 한 줄 */
  line: string;
}

/** 한 번 늘리기 · 줄이기가 들어간 묶음이 쓰는 앞 단 코 수 (늘리기 1코, 줄이기 2코) */
const USE: Record<AutoKind, number> = { inc: 1, dec: 2 };

/** 이 앞 단 콧수에서 한 단을 만들 수 있는지 — 묶음마다 늘리기 · 줄이기 자리가 있어야 한다 */
export function canMake(kind: AutoKind, from: number, per: number): boolean {
  return per >= 1 && from >= per * USE[kind];
}

/** 이 조건으로 이어서 만들 수 있는 가장 많은 단 수 (상한 cap) */
export function maxRounds(kind: AutoKind, from: number, per: number, cap = 30): number {
  let n = from;
  let r = 0;
  while (r < cap && canMake(kind, n, per)) {
    n += kind === 'inc' ? per : -per;
    r++;
  }
  return r;
}

function item(word: string, n: number): string {
  return `${word} ${n}`;
}

/** (… ) x n — n 이 1 이면 괄호 없이 */
function rep(items: string[], n: number): string[] {
  if (n <= 0) return [];
  if (n === 1) return items;
  return [`(${items.join(', ')}) x ${n}`];
}

/** 한 단 본문 — 앞 단 from 코에 per 번 늘리기(줄이기) */
export function roundBody(kind: AutoKind, from: number, per: number, base: AutoBase, shift: boolean): string {
  const sw = stitchWord({ sym: base });
  const op = stitchWord({ sym: kind });
  const use = USE[kind];
  const q = Math.floor(from / per);
  const r = from % per;
  const a = q - use; // 묶음 안의 바탕 코 수
  const group = (sc: number) => (sc > 0 ? [item(sw, sc), item(op, 1)] : [item(op, 1)]);

  if (r === 0 && a === 0) return `${op} ${per}번`;
  if (r === 0) {
    const h = Math.floor(a / 2);
    if (!shift || h === 0 || per < 2) return rep(group(a), per).join(', ');
    // 반 칸 옮기기: 앞에 h 코, 끝에 a-h 코
    return [item(sw, h), item(op, 1), ...rep(group(a), per - 1), item(sw, a - h)].join(', ');
  }
  // 나누어떨어지지 않으면 한 코 큰 묶음 r 개 + 나머지 묶음
  return [...rep(group(a + 1), r), ...rep(group(a), per - r)].join(', ');
}

export function autoRounds(o: AutoOptions): AutoRound[] {
  const out: AutoRound[] = [];
  let n = o.from;
  for (let i = 0; i < o.rounds && canMake(o.kind, n, o.per); i++) {
    const body = roundBody(o.kind, n, o.per, o.base, o.stagger && i % 2 === 1);
    n += o.kind === 'inc' ? o.per : -o.per;
    const no = o.startNo + i;
    out.push({ no, body, count: n, line: `${no}단: ${body} (${n}코)` });
  }
  return out;
}
