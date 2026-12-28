import { layoutAround } from './layout/around';
import { STITCHES, consumeOf } from './stitches';
import { joinRingCount, type FlatDir, type JoinMode, type ParsedPattern, type Round, type Shape, type StitchToken } from './types';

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
  return tokens.reduce((n, t) => n + (t.sym === 'ch' ? 1 : (STITCHES[t.sym].spaces ?? 0)), 0);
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
    n += consumeOf(t);
  });
  return n;
}

/** 다음 단이 떠 들어갈 수 있는 자리 수 (본 코 + 단 안의 빼뜨기) */
export function workableCount(tokens: StitchToken[]): number {
  return tokens.reduce((n, t, i) => {
    if (t.sym === 'ch') return n;
    if (t.sym === 'sl' && i === tokens.length - 1) return n;
    return n + STITCHES[t.sym].produce;
  }, 0);
}

/**
 * 다리 잇기 1단이 안 맞을 때 사이 사슬 수 제안.
 * 사슬 1코는 이음 한 바퀴에 2자리(양쪽)를 만들므로, 다리 둘레 합과의 차이가 짝수일 때만 사슬로 맞출 수 있다.
 */
export function chainSuggestion(legs: [number, number], chains: number, consumed: number): string {
  const legSum = legs[0] + legs[1];
  const diff = consumed - legSum;
  if (diff < 0) return `사슬을 없애도 다리 둘레만 ${legSum}코라 사이 사슬 수로는 맞출 수 없습니다.`;
  if (diff % 2 === 0) {
    const c = diff / 2;
    return c === 0
      ? `💡 사이 사슬 없이 두 다리를 바로 이으면 ${consumed}코로 맞습니다.`
      : `💡 사이 사슬을 ${chains}코 → ${c}코로 바꾸면 ${consumed}코로 맞습니다.`;
  }
  const lo = (diff - 1) / 2;
  const hi = lo + 1;
  return `💡 사슬은 양쪽에 1코씩 2코 단위로 바뀌어 ${consumed}코는 사슬만으로 맞출 수 없습니다. 사슬 ${lo}코(${legSum + lo * 2}코) 또는 ${hi}코(${legSum + hi * 2}코)에 맞춰 1단을 1코 고쳐 주세요.`;
}

export function validatePattern(
  parsed: ParsedPattern,
  opts: { shape: Shape; join: JoinMode; flatDir?: FlatDir },
): PatternReport {
  /** 단 시작 자리(«…코째부터»)는 평면 · 둘레뜨기(펼친 그림)에서만 그린다 — 다른 방식이면 알려 준다 */
  const aroundOff = !(opts.shape === 'flat' && opts.flatDir === 'round');
  const aroundHint = '시작 자리(«…코째부터»)는 평면의 «둘레뜨기(펼친 그림)» 에서만 그림에 나옵니다. 파츠 설정에서 뜨는 방향을 둘레뜨기로 바꿔 주세요.';
  /** 단 중간에서 돌아서기(«…코 남기고 돌아서기»)는 평면 왕복에서만 그린다 */
  const shortRows = opts.shape === 'flat' && (opts.flatDir ?? 'turn') === 'turn';
  const leaveHint = '«…코 남기고 돌아서기» 는 평면의 「왕복」에서만 그림에 나옵니다. 콧수는 그대로 셉니다.';
  /**
   * 남겨 둔 코 (왕복): 남긴 단이 가던 쪽 끝에 그대로 남아, 같은 쪽으로 가는 뒤 단이 이어서 떠 넣을 수 있다.
   * side = 그 단의 진행 방향 (단 번호 순서로 번갈아 바뀐다: 0 · 1). 가까운(나중에 남긴) 것부터 쓴다.
   */
  const pending: { side: number; n: number }[] = [];
  const reports: RoundReport[] = [];
  let prev: Round | null = null;

  parsed.rounds.forEach((r, idx) => {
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
      } else if (r.tokens.some((t) => t.space)) {
        bump('warn');
        messages.push('이전 단에 사슬이 없어 떠 넣을 사슬 구멍이 없습니다. 이전 단에 사슬을 적었는지 확인해 주세요.');
      } else if (r.leave) {
        // «N코 남기고 돌아서기»: 이전 단 = 뜬 코 + 남긴 코
        const used = consumed + r.leave;
        if (used < avail) {
          bump('warn');
          messages.push(`이전 단 ${avail}코 중 ${consumed}코를 뜨고 ${r.leave}코를 남겨, ${avail - used}코가 비었습니다.`);
        } else if (used > avail) {
          bump('error');
          messages.push(`이전 단은 ${avail}코인데 ${consumed}코를 뜨고 ${r.leave}코를 남긴다고 적었습니다 (${used - avail}코 초과).`);
        }
      } else {
        // 같은 쪽으로 가는 단은 앞서 남겨 둔 코까지 이어서 뜰 수 있다 (왕복이 아니면 쪽을 가리지 않고 콧수만 센다)
        const side = idx % 2;
        const mine = (p: { side: number }) => !shortRows || p.side === side;
        const reach = pending.filter(mine).reduce((n, p) => n + p.n, 0);
        if (consumed < avail) {
          bump('warn');
          messages.push(`이전 단 ${avail}코 중 ${consumed}코만 떴습니다 (${avail - consumed}코 남음).`);
        } else if (consumed > avail + reach) {
          bump('error');
          messages.push(
            reach
              ? `이전 단 ${avail}코 + 남겨 둔 ${reach}코인데 ${consumed}코에 떠 넣었습니다 (${consumed - avail - reach}코 초과).`
              : `이전 단은 ${avail}코인데 ${consumed}코에 떠 넣었습니다 (${consumed - avail}코 초과).`,
          );
        } else if (consumed > avail) {
          // 남겨 둔 코를 가까운 것부터 쓴다
          let take = consumed - avail;
          for (let k = pending.length - 1; k >= 0 && take > 0; k--) {
            if (!mine(pending[k])) continue;
            const use = Math.min(take, pending[k].n);
            pending[k].n -= use;
            take -= use;
            if (pending[k].n === 0) pending.splice(k, 1);
          }
        }
      }
    } else if (parsed.start.type === 'chain') {
      const base = parsed.start.chains;
      // 평면: 한쪽만 / 타원: 기초 사슬 양쪽을 돌아가며 뜨고, 양쪽 끝 사슬에는 여러 코를 떠 넣어 둥글린다 (끝마다 4코까지 더, 문의 #293)
      const maxUse = opts.shape === 'flat' ? base : base * 2 + 8;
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
        if (consumed !== ring) messages.push(chainSuggestion(legs, parsed.start.chains, consumed));
      }
    } else if (parsed.start.type === 'none' && opts.shape !== 'flat') {
      bump('warn');
      messages.push('시작 방법이 없습니다. "시작: 매직링"(나선뜨기), "시작: 원형뜨기"(빼뜨기 마무리) 또는 "시작: 사슬 N코"를 적어 주세요.');
    }

    if (r.leave) {
      pending.push({ side: idx % 2, n: r.leave });
      if (!shortRows) {
        bump('warn');
        messages.push(leaveHint);
      }
    }

    if (aroundOff && (r.from != null || (!prev && parsed.start.from != null))) {
      bump('warn');
      messages.push(aroundHint);
    }

    reports.push({ number: r.number, stitches, chainSpaces, consumed, expected: r.expected, status, messages });
    prev = r;
  });

  const total = reports.reduce((n, r) => n + r.stitches, 0);
  // 둘레뜨기: 적은 시작 자리가 이전 단 코 한가운데면 그림은 가장 가까운 코 사이에 그린다 — 다르게 그렸다고 알려 준다
  if (!aroundOff && parsed.rounds.some((r) => r.from != null)) {
    layoutAround(parsed).rounds.forEach((l, i) => {
      const asked = parsed.rounds[i]?.from;
      const drawn = l.seamHandle?.from;
      const rep = reports[i];
      if (asked == null || drawn == null || asked === drawn || !rep) return;
      rep.messages.push(`${asked}코째는 이전 단 코 한가운데라 그림에서는 가까운 코 사이인 ${drawn}코째에 그렸습니다. 글도 «${drawn}코째부터» 로 고쳐 주세요.`);
      if (rep.status === 'ok') rep.status = 'warn';
    });
  }
  return { rounds: reports, total, ok: reports.every((r) => r.status !== 'error') };
}
