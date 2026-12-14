import { STITCHES } from './stitches';
import { joinRingCount, type JoinMode, type ParsedPattern, type Round, type Shape, type StitchToken } from './types';

export type RoundStatus = 'ok' | 'warn' | 'error';

export interface RoundReport {
  number: number;
  /** 단의 본 콧수 (기둥 사슬·빼뜨기·단 안의 사슬 제외) */
  stitches: number;
  /** 단 안에서 뜬 사슬 수 (모서리 사슬 공간 등) */
  chainSpaces: number;
  /** 이전 단에서 떠 들어간 코 수 */
  consumed: number;
  expected: number | null;
  status: RoundStatus;
  messages: string[];
}

export interface PatternReport {
  rounds: RoundReport[];
  total: number;
  ok: boolean;
}

export function stitchCount(tokens: StitchToken[]): number {
  return tokens.reduce((n, t) => n + (STITCHES[t.sym].counted ? STITCHES[t.sym].produce : 0), 0);
}

export function chainCount(tokens: StitchToken[]): number {
  return tokens.filter((t) => t.sym === 'ch').length;
}

/**
 * 이전 단에서 소비하는 코 수.
 * - 사슬은 이전 단 코를 쓰지 않는다.
 * - 단 끝의 빼뜨기는 첫 코에 연결하는 마무리이므로 소비로 치지 않는다.
 */
export function consumedCount(tokens: StitchToken[]): number {
  let n = 0;
  tokens.forEach((t, i) => {
    if (t.sym === 'ch') return;
    if (t.sym === 'sl' && i === tokens.length - 1) return;
    n += STITCHES[t.sym].consume;
  });
  return n;
}

/** 다음 단이 떠 들어갈 수 있는 자리 수 (본 코 + 단 안의 빼뜨기) */
function workableCount(tokens: StitchToken[]): number {
  return tokens.reduce((n, t, i) => {
    if (t.sym === 'ch') return n;
    if (t.sym === 'sl' && i === tokens.length - 1) return n;
    return n + STITCHES[t.sym].produce;
  }, 0);
}

export function validatePattern(
  parsed: ParsedPattern,
  opts: { shape: Shape; join: JoinMode },
): PatternReport {
  const reports: RoundReport[] = [];
  let prev: Round | null = null;

  for (const r of parsed.rounds) {
    const stitches = stitchCount(r.tokens);
    const chainSpaces = chainCount(r.tokens);
    const consumed = consumedCount(r.tokens);
    const messages: string[] = [];
    let status: RoundStatus = 'ok';
    const bump = (s: RoundStatus) => {
      if (s === 'error' || (s === 'warn' && status === 'ok')) status = s;
    };

    if (r.expected != null && r.expected !== stitches) {
      bump('error');
      messages.push(`적힌 콧수는 ${r.expected}코인데 계산하면 ${stitches}코입니다.`);
    }

    if (prev) {
      const avail = workableCount(prev.tokens);
      const prevHasSpaces = chainCount(prev.tokens) > 0;
      if (prevHasSpaces) {
        // 사슬 공간에 떠 넣는 단은 코 단위로 정확히 맞출 수 없으므로 참고만 한다
      } else if (consumed < avail) {
        bump('warn');
        messages.push(`이전 단 ${avail}코 중 ${consumed}코만 떴습니다 (${avail - consumed}코 남음).`);
      } else if (consumed > avail) {
        bump('error');
        messages.push(`이전 단은 ${avail}코인데 ${consumed}코에 떠 넣었습니다 (${consumed - avail}코 초과).`);
      }
    } else if (parsed.start.type === 'chain') {
      const base = parsed.start.chains;
      // 평면: 한쪽만 / 타원: 기초 사슬 양쪽을 돌아가며 뜬다
      const maxUse = opts.shape === 'flat' ? base : base * 2;
      if (consumed > maxUse) {
        bump('error');
        messages.push(`기초 사슬 ${base}코에 ${consumed}코를 떠 넣을 수 없습니다.`);
      }
    } else if (parsed.start.type === 'join') {
      // 다리 잇기: 두 다리 둘레 + 사슬 양쪽이 이전 단 역할을 한다 (다리 파트를 못 찾으면 확인하지 않는다)
      const ring = joinRingCount(parsed.start);
      const legs = parsed.start.join?.legs;
      if (ring != null && legs) {
        const what = `다리 ${legs[0]}코 + ${legs[1]}코${parsed.start.chains ? ` + 사슬 양쪽 ${parsed.start.chains * 2}코` : ''}, 모두 ${ring}코`;
        if (consumed < ring) {
          bump('warn');
          messages.push(`${what} 중 ${consumed}코만 떴습니다 (${ring - consumed}코 남음).`);
        } else if (consumed > ring) {
          bump('error');
          messages.push(`${what}인데 ${consumed}코에 떠 넣었습니다 (${consumed - ring}코 초과).`);
        }
      }
    } else if (parsed.start.type === 'none' && opts.shape !== 'flat') {
      bump('warn');
      messages.push('시작 방법이 없습니다. "시작: 매직링" 또는 "시작: 사슬 N코"를 적어 주세요.');
    }

    reports.push({ number: r.number, stitches, chainSpaces, consumed, expected: r.expected, status, messages });
    prev = r;
  }

  const total = reports.reduce((n, r) => n + r.stitches, 0);
  return { rounds: reports, total, ok: reports.every((r) => r.status !== 'error') };
}
