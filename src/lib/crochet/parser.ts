import { SAME_SPOT_REST, STITCHES, aliasPattern, lookupAlias, plainOfHeight, symbolsVersion, turningChainsFor } from './stitches';
import { joinRingCount, type JoinMode, type LoopMod, type ParseContext, type ParsedPattern, type PatternStart, type RepeatInfo, type StitchId, type StitchToken } from './types';
import { fromEnglish } from './english';
import { chainCount, consumedCount, stitchCount, workableCount } from './validate';

// 서술형 도안 텍스트 → 구조화된 도안 모델
//
// 지원하는 표기 예시
//   시작: 매직링 (나선뜨기)   / 시작: 원형뜨기 (빼뜨기 마무리) / 시작: 사슬 8코 / 기초코: 사슬 10코
//   1단: 매직링에 짧은뜨기 6코 (6코)
//   2단: 늘리기 6번 (12코)
//   3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)
//   4~8단: 짧은뜨기 18코          ← 범위 단은 같은 단을 여러 번 펼친다
//   9단: 뒷이랑 짧은뜨기 18코
//   10단: [짧은뜨기 1, 줄이기 1] 6회 반복 = 12코
//   *한길긴뜨기 3, 사슬 2* x 4
//   7~11단: 한코에 하나씩 반복   ← 이전 단 각 코에 1코씩 (기호를 안 쓰면 이전 단의 기본 코)
//   시작: 다리 잇기 (다리, 사슬 3)   ← 두 다리를 사슬로 이어 몸통 1단을 뜬다 (다리 둘레 × 2 + 사슬 × 2)
//   4~30단: 1~3단 반복   ← 앞에 적은 여러 단을 한 세트로 차례로 되풀이한다
//   # 메모 줄 (무시)

/** 뜨기 이름 정규식 — 내 기호를 등록하면 다시 만든다 */
let stitchRe = { v: -1, re: /$^/ };
function STITCH_RE(): RegExp {
  if (stitchRe.v !== symbolsVersion()) stitchRe = { v: symbolsVersion(), re: new RegExp(`^(?:(뒷이랑|앞이랑)\\s*)?(${aliasPattern()})`, 'i') };
  return stitchRe.re;
}
const IRANG_RE = /^이랑\s*뜨기/;
/**
 * 기호로 적은 뜨기 (문의 #40): × X x = 짧은뜨기, ∨ V v = 늘리기, ∧ Λ A = 줄이기, W = 3코 늘리기,
 * T = 긴뜨기, Ŧ F = 한길긴뜨기, ○ O = 사슬, ● = 빼뜨기. 뒤에 글자가 이어지면(영어 낱말 · «X자») 기호로 보지 않는다.
 */
const SYMBOL_RE = /^(?:(뒷이랑|앞이랑)\s*)?([×✕✖xXＸ∨vVＶ∧ΛＡAWＷTＴŦFＦ○◯〇OＯ●•])(?![A-Za-z\p{Script=Hangul}])/u;
const SYMBOL_OF: Record<string, StitchId> = {
  '×': 'sc', '✕': 'sc', '✖': 'sc', x: 'sc', X: 'sc', 'Ｘ': 'sc',
  '∨': 'inc', v: 'inc', V: 'inc', 'Ｖ': 'inc',
  '∧': 'dec', 'Λ': 'dec', A: 'dec', 'Ａ': 'dec',
  W: 'inc3', 'Ｗ': 'inc3',
  T: 'hdc', 'Ｔ': 'hdc',
  'Ŧ': 'dc', F: 'dc', 'Ｆ': 'dc',
  '○': 'ch', '◯': 'ch', '〇': 'ch', O: 'ch', 'Ｏ': 'ch',
  '●': 'sl', '•': 'sl',
};
/** 곱하기로도 쓰는 글자 — 바로 앞이 숫자 · «코» · «번» · 닫는 괄호면 «x N 번» 뜻이라 기호로 보지 않는다 */
const TIMES_CHARS = new Set(['×', '✕', '✖', 'x', 'X', 'Ｘ']);

/** str 의 pos 자리에서 뜨기 하나(이름 · 기호)를 찾는다 */
function matchStitch(str: string, pos: number): { sym: StitchId; loop?: LoopMod; len: number } | null {
  const rest = str.slice(pos);
  const sm = rest.match(STITCH_RE());
  if (sm) {
    const sym = lookupAlias(sm[2]);
    if (sym) return { sym, loop: loopOf(sm[1]), len: sm[0].length };
  }
  const ym = rest.match(SYMBOL_RE);
  if (ym) {
    const before = str.slice(0, pos + (ym[0].length - ym[2].length)).trimEnd();
    if (TIMES_CHARS.has(ym[2]) && /(?:\d|코|번|[)\]}）*])$/.test(before)) return null;
    return { sym: SYMBOL_OF[ym[2]], loop: loopOf(ym[1]), len: ym[0].length };
  }
  return null;
}
const NUM_AFTER_RE = /^\s*(?:[x×X*]\s*)?(\d+)\s*(?:코|번|회|개|st|sts)?/;
const NUM_BEFORE_RE = /^(\d+)\s*(?:코\s*)?(?=\S)/;
const REPEAT_RE = /^\s*(?:(?:[x×X*]\s*(\d+)\s*(?:회|번)?)|(?:(\d+)\s*(?:회|번)))\s*(?:반복)?/;
/** 단 번호 머리 («3단:» · «5~28단:» · «R3:») — 도식 편집(edit.ts)도 같이 쓴다 */
/** 단 번호 머리 «3단:» · «4~8단:» · «4단~8:» · «4단~8단:» — 셋째 묶음은 둘레뜨기의 단별 시작 자리 «2단 (5코째부터):» 의 괄호 */
export const ROUND_PREFIX_RE = /^\s*(?:R|r|라운드\s*)?(\d+)\s*(?:(?:단|열|줄)?\s*[-~–]\s*(\d+))?\s*(?:단|열|줄|R|r)?(\s*[(（]\s*(?:오른쪽\s*(?:끝)?\s*에서\s*)?\d+\s*(?:코\s*째|번\s*째\s*코)[^)）]*[)）])?\s*[:：.)]\s*/;
/** 세트 반복의 본문 «1~3단 반복» · «1단~3단을 반복» · «2단 반복» (단 번호 머리와 끝 콧수를 뗀 뒤) */
export const SET_BODY_RE = /^\s*(\d+)\s*단?\s*(?:[-~–]\s*(\d+)\s*단?\s*)?(?<=단\s*)(?:을|를)?\s*반복\s*$/;
/** 세트 반복을 뜻하는 듯한데 정해 둔 표기가 아닌 말 («1~3단과 같음» · «1~3단 9번 반복») */
const SET_LIKE_RE = /^\s*\d+\s*(?:단?\s*[-~–]\s*\d+\s*)?단.*(?:반복|같|동일|처럼|되풀이)/;
const SET_RIGHT = '바른 표기: «4~30단: 1~3단 반복» 처럼 몇 단부터 몇 단까지인지 적어 주세요.';
export const START_RE = /^\s*(시작|기초코|기초\s*사슬|시작코)\s*[:：]\s*(.*)$/;
const EXPECT_TAIL_RE = /(?:[([]\s*(?:총\s*)?(\d+)\s*(?:코|sts?)?\s*[)\]]|(?:=|→|->)\s*(?:총\s*)?(\d+)\s*(?:코|sts?)?)\s*$/;

/**
 * «기둥포함» = 기둥 사슬을 그 단 첫 코 1개로 센다 (문의 #75).
 *  «기둥포함 한길긴뜨기 11 (12코)» — 적힌 코 + 기둥 1코
 *  «한길긴뜨기 12코 (기둥코 포함) (12코)» — 적힌 코 안에 기둥이 들어 있음 (적힌 콧수와 같으면 이쪽)
 * 괄호째 적힌 «(기둥 포함)» 은 괄호까지 지운다. «(기둥포함 앞걸어뜨기) x11» 의 여는 괄호는 반복 묶음이라 남긴다.
 */
const STANDING_WORD = '기둥\\s*(?:코|사슬)?\\s*(?:을|를|도)?\\s*포함(?:해서|하여|해|한|된)?';
const STANDING_PAREN_RE = new RegExp(`[(（\\[]\\s*${STANDING_WORD}\\s*[)）\\]]`, 'g');
const STANDING_RE = new RegExp(STANDING_WORD, 'g');
/** 시작 줄 맨 앞에 적은 «기둥포함 사슬 8코» — 모든 단이 기둥포함 (뒤에 적은 «사슬 9코 (기둥 포함)» 은 기초 사슬 수 이야기라 아니다) */
const START_STANDING_RE = new RegExp(`^\\s*${STANDING_WORD}`);

/**
 * 단 앞에 기둥 사슬을 직접 적은 도안 — «기둥 사슬 3코, 한길긴뜨기 11코 (12코)» · «기둥 3코, …» · «사슬 3코(기둥), …»
 * 기둥을 1코로 세는지는 적힌 콧수로 가린다(맞는 쪽). 콧수가 없으면 흔한 관례대로
 * 한길긴뜨기 이상은 1코로 세고(«기둥포함» 과 같다), 짧은뜨기 · 긴뜨기는 세지 않는다(적힌 사슬 수만큼 기둥만 그린다).
 */
const LEAD_STANDING_RE = /^\s*(?:기둥\s*(?:사슬|코)?\s*(\d+)\s*(?:코|개)?|사슬\s*(\d+)\s*(?:코|개)?\s*[(（]\s*기둥(?:\s*사슬)?\s*[)）])\s*[,，]?\s*/;
/** 콧수가 안 적혔을 때 기둥을 1코로 세는 첫 코 높이 (한길긴뜨기 = 3) */
const STANDING_COUNTS_FROM = 3;

/**
 * 한 자리에 서로 다른 코를 함께 뜨기 — «(한길긴뜨기 1, 앞걸어뜨기 1 한 코에) x 12» · «한 코에 (한길긴뜨기 1, 앞걸어뜨기 1)»
 * 묶음 안 첫 코만 이전 단 자리를 쓰고, 나머지는 같은 자리(same)에 뜬다.
 * «한 코에 하나씩» 과 섞이지 않게, 괄호 바로 안쪽 끝이나 여는 괄호 바로 앞에 올 때만 표시(⁂)로 바꿔 둔다.
 */
const SAME_MARK = '⁂';
export const SAME_SPOT_HINT =
  '«같은 코에» 뒤의 코를 묶지 않아 코마다 따로 셉니다. 바른 표기: «같은 코에 (한길긴뜨기 1, 사슬 1, 한길긴뜨기 1)» 처럼 괄호로 묶거나, V뜨기면 «V뜨기 1» 로 적어 주세요.';
const SAME_WORD = '(?:한|1|같은)\\s*코에\\s*(?:함께|같이|모두|다)?\\s*(?:떠\\s*넣기|뜨기)?';
const SAME_INSIDE_RE = new RegExp(`[,，]?\\s*${SAME_WORD}\\s*(?=[)\\]}）])`, 'g');
const SAME_BEFORE_RE = new RegExp(`${SAME_WORD}\\s*(?=[(\\[{（])`, 'g');
/**
 * 사슬 구멍에 떠 넣기 — «(사슬 구멍에 짧은뜨기 3코, 사슬 3) x 6» · «사슬 3코 구멍에 (한길긴뜨기 2, 사슬 2, 한길긴뜨기 2)»
 * 뒤에 오는 코(또는 괄호 묶음)를 앞 단 사슬 아래 빈 곳 하나에 모두 떠 넣는다: 첫 코가 그 구멍(space)을 쓰고 나머지는 같은 자리(same).
 * «사슬» 을 사슬뜨기로 읽지 않게 말 전체를 표시(⁑)로 바꿔 둔다. «고리» 는 매직링 고리와 헷갈려 «사슬 고리» 일 때만.
 */
const SPACE_MARK = '⁑';
const SPACE_RE =
  /(?:(?:앞\s*단\s*(?:의\s*)?)?사슬\s*(?:\d+\s*(?:코|개)?\s*)?(?:의\s*)?(?:구멍|공간|고리|아치)|(?:앞\s*단\s*(?:의\s*)?)?(?:사슬\s*)?(?:구멍|공간))\s*(?:안\s*)?(?:에|마다)(?:\s*(?:떠\s*넣기|뜨기))?/g;
function markSameSpot(body: string): string {
  return body
    .replace(SPACE_RE, ` ${SPACE_MARK} `)
    .replace(SAME_INSIDE_RE, ` ${SAME_MARK}`)
    .replace(SAME_BEFORE_RE, `${SAME_MARK} `);
}

/** tokens[from..] 을 사슬 구멍 하나에 떠 넣은 묶음으로 표시한다 (첫 코 space, 그 뒤 코 · 사슬은 same) */
function intoSpace(tokens: StitchToken[], from: number): void {
  const first = tokens.findIndex((t, i) => i >= from && STITCHES[t.sym].counted);
  if (first < 0) return;
  tokens[first].space = true;
  delete tokens[first].same;
  for (let i = first + 1; i < tokens.length; i++) tokens[i].same = true;
}

/** 기둥포함 단: 첫 코 자리에 기둥(높이에 맞는 기본 코)을 둔다 — 덧붙이거나(add) 첫 코를 기둥으로 바꾼다(replace) */
function withStanding(tokens: StitchToken[], mode: 'add' | 'replace'): StitchToken[] {
  const main = tokens.find((t) => STITCHES[t.sym].counted);
  if (!main) return tokens;
  const sym = plainOfHeight(STITCHES[main.sym].height);
  const first = tokens[0];
  const plainFirst = first && STITCHES[first.sym].counted && STITCHES[first.sym].consume === 1 && STITCHES[first.sym].produce === 1;
  if (mode === 'replace' && plainFirst) return [{ sym, standing: true }, ...tokens.slice(1)];
  // 늘리기로 시작하면 기둥이 그 첫 코를 맡고, 남은 코는 같은 자리에 뜬다 — «기둥포함 (앞걸어뜨기 2코 늘려뜨기) x 12 (24코)»
  const rest = first && SAME_SPOT_REST[first.sym];
  if (mode === 'replace' && rest) return [{ sym, standing: true }, { sym: rest, same: true, ...(first.loop ? { loop: first.loop } : {}) }, ...tokens.slice(1)];
  return [{ sym, standing: true }, ...tokens];
}

// «한 코에 하나씩» = 이전 단 모든 코에 1코씩 (늘림 · 줄임 없이)
const EACH_RE = /(?:(?:한|1|각|매|모든)\s*코\s*(?:에|마다)\s*(?:(?:하나|한\s*코|1\s*코|한\s*개|1\s*개)\s*씩)?|코\s*마다\s*(?:하나|한\s*코|1\s*코)\s*씩|(?:한|1)\s*코\s*씩)/;
/** 늘리기 · 줄이기 기호의 기본 코 */
const BASE_OF: Partial<Record<StitchId, StitchId>> = {
  inc: 'sc', inc3: 'sc', dec: 'sc', sc3tog: 'sc', hdc_inc: 'hdc', hdc_dec: 'hdc', dc_inc: 'dc', dc_dec: 'dc', dc_inc3: 'dc', dc3tog: 'dc',
};

/** 이전 단에서 가장 많이 쓴 기본 코 (사슬 · 빼뜨기 제외) */
function baseStitchOf(tokens: StitchToken[]): StitchId {
  const n = new Map<StitchId, number>();
  for (const t of tokens) {
    if (t.sym === 'ch' || t.sym === 'sl') continue;
    const b = BASE_OF[t.sym] ?? t.sym;
    n.set(b, (n.get(b) ?? 0) + 1);
  }
  let best: StitchId = 'sc';
  let max = 0;
  n.forEach((v, k) => {
    if (v > max) [best, max] = [k, v];
  });
  return best;
}

// 해석 대상이 아닌 연결어 (경고하지 않고 넘어간다)
const FILLER_RE = /(?:(?:하나|한\s*개|1\s*개)\s*씩|(?:매직링\s*)?고리\s*안에|매직링에|매직링|원형코에|원형코|에|코에|코마다|각\s*코에|다음\s*코에|같은\s*코에|첫\s*코에|둘째\s*코부터|두\s*번째\s*코부터|기둥코|그대로|변화\s*없이|반복|까지|부터|하고|후|및|그리고|then|in|each|st|sts|ring|mr|[,、;/·+&:]|\s)/i;

export function parsePattern(text: string, ctx?: ParseContext): ParsedPattern {
  const lines = (text || '').split('\n');
  const result: ParsedPattern = { start: { type: 'none', chains: 0 }, rounds: [], warnings: [] };

  let autoIdx = 0;
  /** 시작 줄이 «기둥포함 …» — 단마다 적지 않아도 모든 단이 기둥포함 (문의 #293) */
  let allStanding = false;
  /** 기둥 사슬을 직접 적었는데 1코로 세지 않는 단 — 적힌 사슬 수만큼 기둥을 그린다 */
  const ownTurning = new Map<object, number>();
  /** 세트 반복 «first~last단: a~b단 반복» — 앞에 적은 단을 차례로 본떠 넣는다 */
  const readSet = (line: number, first: number, last: number, a: number, b: number, startAt: number | undefined, expected: number | null) => {
    const warn = (msg: string) => void result.warnings.push({ line, msg });
    const name = a === b ? `${a}단` : `${a}~${b}단`;
    if (last < first || b < a) return warn(`단 번호의 앞뒤가 바뀌었습니다. ${SET_RIGHT}`);
    if (b >= first) return warn(`${name}은 이 줄보다 앞에 있는 단이어야 반복할 수 있습니다.`);
    if (last - first >= 200) return warn('단 범위가 너무 큽니다.');
    const srcs = result.rounds.flatMap((r, i) => (r.number >= a && r.number <= b ? [i] : []));
    if (srcs.length !== b - a + 1) return warn(`반복할 ${name}을 앞에서 모두 찾지 못했습니다. 그 단을 먼저 적어 주세요.`);
    for (let n = first; n <= last; n++) {
      const i = srcs[(n - first) % srcs.length];
      const r0 = result.rounds[i];
      const round = {
        ...r0,
        number: n,
        tokens: r0.tokens.map((t) => ({ ...t })),
        line,
        set: { from: a, to: b, first, last, src: r0.set?.src ?? i },
        ...(startAt != null ? { from: startAt } : {}),
        ...(n === last && expected != null ? { expected } : {}),
      };
      result.rounds.push(round);
      const own = ownTurning.get(r0);
      if (own != null) ownTurning.set(round, own);
    }
    autoIdx = last;
  };
  const readLine = (raw: string, lineNo: number) => {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) return;

    const sm = line.match(START_RE);
    if (sm) {
      result.start = parseStart(sm[2]);
      allStanding = START_STANDING_RE.test(sm[2]);
      if (result.start.type === 'join' && ctx) resolveJoin(result, ctx, lineNo + 1);
      return;
    }

    let body = line;
    /** 이 단만 정한 시작 자리 «2단 (5코째부터): …» */
    let startAt: number | undefined;
    const rf = body.match(ROW_FROM_PAREN_RE);
    if (rf) {
      startAt = parseInt(rf[1], 10);
      body = body.replace(ROW_FROM_PAREN_RE, '');
    }
    let from: number | null = null;
    let to: number | null = null;
    const pm = body.match(ROUND_PREFIX_RE);
    if (pm) {
      from = parseInt(pm[1], 10);
      to = pm[2] ? parseInt(pm[2], 10) : from;
      body = body.slice(pm[0].length);
    }
    const rl = startAt == null ? body.match(ROW_FROM_LEAD_RE) : null;
    if (rl) {
      startAt = parseInt(rl[1], 10);
      body = body.slice(rl[0].length);
    }
    const setBody = body.replace(EXPECT_TAIL_RE, '');
    const setM = setBody.match(SET_BODY_RE);
    if (setM && from != null) {
      const tail = body.match(EXPECT_TAIL_RE);
      return readSet(lineNo + 1, from, to ?? from, parseInt(setM[1], 10), parseInt(setM[2] ?? setM[1], 10), startAt, tail ? parseInt(tail[1] ?? tail[2], 10) : null);
    }
    if (setM || (SET_LIKE_RE.test(setBody) && parseSequence(setBody).tokens.length === 0)) {
      result.warnings.push({ line: lineNo + 1, msg: `앞 단을 되풀이하는 말로 보이는데 읽지 못했습니다. ${SET_RIGHT}` });
      return;
    }
    /** 단 앞 빼뜨기로 자리 옮기기 «빼뜨기 2코로 이동, …» — 콧수에 들지 않는다 */
    let moveBy: number | undefined;
    const mv = body.match(MOVE_RE);
    if (mv) {
      moveBy = parseInt(mv[1], 10);
      body = body.slice(mv[0].length);
    }

    let expected: number | null = null;
    const em = body.match(EXPECT_TAIL_RE);
    if (em) {
      expected = parseInt(em[1] ?? em[2], 10);
      body = body.slice(0, em.index).trim();
    }
    /** 단 끝 «…, 4코 남기고 돌아서기» — 남긴 코는 콧수에 들지 않는다 */
    let leave: number | undefined;
    const lv = body.match(LEAVE_RE);
    if (lv) {
      leave = parseInt(lv[1], 10);
      body = body.slice(0, lv.index).trim();
    }

    let standing = false;
    if (body.search(STANDING_RE) >= 0) {
      standing = true;
      body = body.replace(STANDING_PAREN_RE, ' ').replace(STANDING_RE, ' ').replace(/\s+/g, ' ').trim();
    }
    /** 단 앞에 직접 적은 기둥 사슬 수 */
    let leadChains: number | null = null;
    const lm = standing ? null : body.match(LEAD_STANDING_RE);
    if (lm) {
      leadChains = parseInt(lm[1] ?? lm[2], 10);
      body = body.slice(lm[0].length).trim();
    }

    const isFirst = result.rounds.length === 0;
    if (isFirst && /매직링|원형코|magic\s*ring/i.test(body) && result.start.type === 'none') {
      result.start = { type: 'magic', chains: 0, ring: 'spiral' };
    }

    body = markSameSpot(body);
    // «한 코에 하나씩»: 기호가 없거나 한 번만 적혔으면 이전 단 콧수만큼 펼친다
    const each = EACH_RE.exec(body);
    if (each) body = (body.slice(0, each.index) + ' ' + body.slice(each.index + each[0].length)).trim();

    const parsedSeq = parseSequence(body);
    const unknown = parsedSeq.unknown;
    let tokens = parsedSeq.tokens;
    let repeat = parsedSeq.repeat;
    if (each && tokens.length <= 1) {
      const prev = result.rounds[result.rounds.length - 1];
      const ring = joinRingCount(result.start);
      if (!prev && ring != null) {
        // 다리 잇기 1단: 이음 한 바퀴(두 다리 둘레 + 사슬 양쪽)의 모든 코에 1코씩
        const sym = tokens[0]?.sym ?? 'sc';
        const loop = tokens[0]?.loop;
        tokens = Array.from({ length: Math.min(MAX_ROUND_TOKENS, Math.floor(ring / Math.max(1, STITCHES[sym].consume))) }, () => (loop ? { sym, loop } : { sym }));
        repeat = undefined;
      } else if (!prev) {
        result.warnings.push({ line: lineNo + 1, msg: `"${each[0].trim()}" 은 이전 단이 있어야 쓸 수 있습니다.` });
      } else {
        const sym = tokens[0]?.sym ?? baseStitchOf(prev.tokens);
        const n = Math.floor(stitchCount(prev.tokens) / Math.max(1, STITCHES[sym].consume));
        const loop = tokens[0]?.loop;
        tokens = Array.from({ length: Math.min(MAX_ROUND_TOKENS, n) }, () => (loop ? { sym, loop } : { sym }));
        repeat = undefined;
      }
    }
    // 괄호와 함께 쓰지 않은 «같은 코에» 는 읽지 못해 코마다 따로 센다 — 바른 표기를 알려 준다
    if (/같은\s*코에/.test(body)) {
      result.warnings.push({ line: lineNo + 1, msg: SAME_SPOT_HINT });
    }
    if (unknown.length) {
      const hint = notationHint(unknown.join(' '));
      result.warnings.push({ line: lineNo + 1, msg: `해석하지 못한 부분: "${unknown.join('", "')}"${hint ? `. 바른 표기: ${hint}` : ''}` });
    }
    if (parsedSeq.capped) {
      result.warnings.push({ line: lineNo + 1, msg: `한 단이 ${MAX_ROUND_TOKENS}코를 넘어 ${MAX_ROUND_TOKENS}코까지만 그립니다. 반복 횟수를 확인해 주세요.` });
    }

    // 첫 줄 앞머리의 사슬 = 기초 사슬 (예: "1단: 사슬 8코, 짧은뜨기 7코" 또는 "1단: 사슬 8코 (8코)")
    let work = tokens;
    if (isFirst && result.start.type === 'none') {
      let lead = 0;
      while (lead < work.length && work[lead].sym === 'ch') lead++;
      if (lead > 0) {
        result.start = { type: 'chain', chains: lead };
        work = work.slice(lead);
        // 기초 사슬을 떼어냈으니 반복 위치도 당긴다 (반복이 기초 사슬과 겹치면 버린다)
        repeat = repeat && repeat.start >= lead ? { ...repeat, start: repeat.start - lead } : undefined;
        if (work.length === 0) {
          // 기초 사슬만 있는 줄은 단이 아니라 시작코
          return;
        }
      }
    }

    if (work.length === 0) {
      result.warnings.push({ line: lineNo + 1, msg: '기호를 하나도 찾지 못했습니다.' });
      return;
    }

    // 기둥을 직접 적은 단(«기둥 0코, …») · 기둥이 든 내 기호로 시작하는 단은 적힌 대로
    if (allStanding && leadChains == null && !STITCHES[work[0].sym].standing) standing = true;

    let ownChains: number | null = null;
    if (leadChains != null) {
      const n = stitchCount(work);
      const main = work.find((t) => STITCHES[t.sym].counted);
      const byHabit = !!main && STITCHES[main.sym].height >= STANDING_COUNTS_FROM;
      const counts = expected != null && n + 1 === expected ? true : expected != null && n === expected ? false : byHabit;
      if (counts) standing = true;
      else ownChains = leadChains;
    }

    if (standing) {
      // 적힌 콧수와 이미 같거나 «한 코에 하나씩» 으로 이전 단만큼 펼쳤으면 첫 코가 기둥, 아니면 기둥 1코를 더한다
      const mode = (each && tokens.length > 1) || (expected != null && stitchCount(work) === expected) ? 'replace' : 'add';
      let next = withStanding(work, mode);
      // «기둥포함 한길긴뜨기 1코, …» 가 이전 단보다 꼭 1자리 넘치면 기둥과 그 첫 코를 한 코에 뜬 것 (기둥 + 1코 = 늘리기)
      const prev = result.rounds[result.rounds.length - 1];
      const firstWork = next[1];
      if (
        mode === 'add' &&
        prev &&
        chainCount(prev.tokens) === 0 &&
        firstWork &&
        !firstWork.same &&
        !firstWork.loop &&
        firstWork.sym === next[0].sym &&
        consumedCount(next) === workableCount(prev.tokens) + 1
      ) {
        next = [next[0], { ...firstWork, same: true }, ...next.slice(2)];
      }
      // 기둥이 늘어나면 반복 시작이 한 칸 밀린다. 첫 늘리기를 나눴는데 반복이 거기서 시작하면 묶음이 깨지므로 반복 정보를 버린다
      if (next.length > work.length && repeat) repeat = next[1]?.same && repeat.start === 0 ? undefined : { ...repeat, start: repeat.start + 1 };
      work = next;
    }

    const count = from != null && to != null && to >= from ? to - from + 1 : 1;
    if (count > 200) {
      result.warnings.push({ line: lineNo + 1, msg: '단 범위가 너무 큽니다.' });
      return;
    }
    for (let k = 0; k < count; k++) {
      autoIdx = from != null ? from + k : autoIdx + 1;
      const round = {
        number: autoIdx,
        tokens: work.map((t) => ({ ...t })),
        expected,
        line: lineNo + 1,
        turningChains: 1,
        ...(startAt != null ? { from: startAt } : {}),
        ...(moveBy ? { moveBy } : {}),
        ...(leave ? { leave } : {}),
        ...(repeat ? { repeat: { ...repeat } } : {}),
      };
      result.rounds.push(round);
      if (ownChains != null) ownTurning.set(round, ownChains);
    }
  };
  lines.forEach((raw, lineNo) => {
    // 예상 못 한 글로 파서가 멈춰도 화면은 그대로 두고 그 줄만 경고한다 (편집 중인 글을 잃지 않게)
    try {
      const en = fromEnglish(raw);
      if (en != null) result.english = true;
      readLine(en ?? raw, lineNo);
    } catch {
      result.warnings.push({ line: lineNo + 1, msg: '이 줄을 읽지 못했습니다. 괄호 · 반복 표기를 확인해 주세요.' });
    }
  });

  result.rounds.forEach((r) => {
    r.turningChains = ownTurning.get(r) ?? (r.tokens[0]?.standing ? 0 : turningChainsFor(r.tokens));
  });
  return result;
}

const JOIN_RE = /잇기|이어/;
const RING_RE = /매직링|원형코|원형\s*뜨기|magic/i;
/** 사슬을 고리로 잇는다는 말 («원형코» 외) */
const CLOSE_RE = /원형으로|원형\s*만들|고리로\s*(?:잇|이어|연결)|이어\s*(?:고리|원형)/;

/**
 * 둘레뜨기(펼친 그림)의 단 시작 자리 — «오른쪽에서 9코째부터» · «9코째부터» · «9번째 코에서 시작».
 * 시작 줄에 적으면 모든 단의 기본값, 단 줄에 «2단 (5코째부터): …» 로 적으면 그 단만.
 */
const FROM_CORE = '(?:오른쪽\\s*(?:끝)?\\s*에서\\s*)?(\\d+)\\s*(?:코\\s*째|번\\s*째\\s*코)\\s*(?:부터|에서(?:\\s*시작)?)';
export const FROM_RE = new RegExp(`[,，]?\\s*${FROM_CORE}`);
/** 단 줄: «2단 (5코째부터): …» 의 괄호 · 또는 본문 맨 앞 «5코째부터, …» */
/**
 * 단 앞 빼뜨기로 자리 옮기기: «빼뜨기 2코로 이동,» «빼뜨기 2코 이동 후» «빼뜨기로 2코 이동하고» «빼뜨기 2코로 사슬 구멍까지 이동»
 * (단 맨 앞에서만 — 단 가운데 «빼뜨기 2코» 는 그대로 빼뜨기 코)
 */
/** 단 끝 «, 4코 남기고 돌아서기» (표기는 이 하나만 — 작성법 «고급 → 단 중간에서 돌아오기») */
export const LEAVE_RE = /[,，]?\s*(\d+)\s*코\s*남기고\s*돌아서기\s*$/;

/**
 * 정해 둔 표기와 비슷한 말을 못 읽었을 때 바른 표기를 알려 준다 (12-17 원칙: 표기는 정해진 하나만, 못 읽으면 바른 표기 안내).
 * 비슷한 말을 늘려 받지 않고, 고쳐 쓸 예시를 보여 준다.
 */
const NOTATION_HINTS: { re: RegExp; right: string }[] = [
  { re: /남기고|남겨|돌아서|돌아\s*오|턴|뒤집/, right: '단 끝에 «짧은뜨기 6코, 4코 남기고 돌아서기 (6코)» 처럼 적어 주세요.' },
  { re: /이동|옮기|옮겨/, right: '단 맨 앞에 «빼뜨기 2코로 이동, 짧은뜨기 12코 (12코)» 처럼 적어 주세요.' },
];
export function notationHint(text: string): string | null {
  return NOTATION_HINTS.find((h) => h.re.test(text))?.right ?? null;
}

export const MOVE_RE =
  /^\s*빼뜨기\s*(?:로\s*)?(\d+)\s*코\s*(?:를\s*)?(?:(?:으로|로|만큼)\s*)?(?:(?:다음\s*)?(?:사슬\s*)?구멍\s*(?:까지|으로|에)?\s*)?(?:자리\s*)?(?:이동|옮기기|옮겨)\s*(?:하고|한\s*(?:뒤|후|다음)|후|해서|하여)?\s*[,，:]?\s*/;

export const ROW_FROM_PAREN_RE = new RegExp(`\\s*[(（]\\s*${FROM_CORE}\\s*[)）]`);
export const ROW_FROM_LEAD_RE = new RegExp(`^\\s*${FROM_CORE}\\s*[,，:]?\\s*`);

/** «매직링» 은 나선뜨기, «원형뜨기» 는 빼뜨기 마무리. «(나선)» · «(빼뜨기 마무리)» 를 덧붙이면 그쪽 (문의 #39) */
function ringMode(s: string): JoinMode {
  if (/나선|spiral/i.test(s)) return 'spiral';
  if (/빼뜨기|닫|joined/i.test(s)) return 'joined';
  return /원형\s*뜨기/.test(s) ? 'joined' : 'spiral';
}

function parseStart(raw: string): PatternStart {
  if (JOIN_RE.test(raw)) return parseJoin(raw);
  // «…, 오른쪽에서 9코째부터»: 둘레뜨기(펼친 그림)의 기본 단 시작 자리
  const fm = raw.match(FROM_RE);
  const from = fm ? parseInt(fm[1], 10) : undefined;
  const s = fm ? raw.replace(FROM_RE, ' ') : raw;
  const withFrom = (st: PatternStart): PatternStart => (from != null ? { ...st, from } : st);
  const m = s.match(/(\d+)/);
  const chain = /사슬|ch/i.test(s) && m;
  // «사슬 12코 원형코» · «사슬 12코로 원형 만들기»: 사슬을 고리로 이어 빙 둘러 뜨는 시작 (매직링이 아니다)
  if (chain && (RING_RE.test(s) || CLOSE_RE.test(s))) return withFrom({ type: 'chain', chains: parseInt(m[1], 10), closed: true });
  if (RING_RE.test(s)) return withFrom({ type: 'magic', chains: 0, ring: ringMode(s) });
  if (chain) return withFrom({ type: 'chain', chains: parseInt(m[1], 10) });
  return withFrom({ type: 'magic', chains: 0 });
}

/**
 * «다리 잇기 (다리, 사슬 3)» · «다리 잇기 (왼다리 + 오른다리, 사슬 3)» · «다리 이어 시작 (다리, 사슬 3)»
 * · «다리 ×2 잇기, 사이 사슬 3». 사슬을 안 적으면 0 (두 다리를 바로 붙인다).
 */
function parseJoin(s: string): PatternStart {
  const cm = s.match(/사슬\s*(\d+)/);
  const chains = cm ? parseInt(cm[1], 10) : 0;
  const paren = s.match(/[(（]([^)）]*)[)）]/);
  let src = paren ? paren[1] : s;
  src = src
    .replace(/사슬\s*\d+\s*코?/g, ' ')
    .replace(/사이|잇기|이어서|이어|시작|[x×X*]\s*2|2\s*개|[,，]/g, ' ');
  const names = src
    .split('+')
    .map((n) => n.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 2);
  // «다리» 를 적지 않은 잇기(하트의 두 원 등)는 이을 파츠가 없어도 된다. 사슬을 고리로 잇는 말은 잘못 읽은 것이라 그대로 알린다
  const loose = !/다리/.test(s) && !/원형|고리/.test(s.replace(/[(（][^)）]*[)）]/g, ''));
  return { type: 'join', chains, join: { names: names.length ? names : [loose ? '원' : '다리'], legs: null, ...(loose ? { loose } : {}) } };
}

/** 다리 파트의 마지막 단 콧수를 찾아 채운다 */
function resolveJoin(result: ParsedPattern, ctx: ParseContext, line: number): void {
  const join = result.start.join;
  if (!join) return;
  const infos = join.names.map((n) => ctx.partInfo(n));
  const missing = join.names.filter((_, i) => !infos[i]);
  if (missing.length) {
    if (join.loose) return;
    result.warnings.push({ line, msg: `이을 파츠 "${missing.join('", "')}" 를 이 작품에서 찾지 못했습니다.` });
    return;
  }
  const [a, b] = infos as { last: number; qty: number }[];
  if (join.names.length === 1) {
    if (a.qty < 2 && !join.loose) result.warnings.push({ line, msg: `"${join.names[0]}" 파츠 수량이 ${a.qty}개입니다. 다리 잇기는 두 개를 잇습니다.` });
    join.legs = [a.last, a.last];
  } else {
    join.legs = [a.last, b.last];
  }
}

/**
 * 한 단에 펼칠 수 있는 코(기호) 수의 상한. 반복을 겹치면(«((…) x 200) x 200») 수십만 코가 되어
 * 화면이 멈추므로 여기서 자르고 경고한다. 실제 도안의 한 단은 수백 코 안쪽이다.
 */
export const MAX_ROUND_TOKENS = 2000;

/** 상한에 걸려 잘랐는지 */
type Over = { hit: boolean };

// 재귀 하강 파서: 괄호 그룹과 반복을 펼쳐서 평평한 토큰 배열로 만든다.
export function parseSequence(str: string): { tokens: StitchToken[]; unknown: string[]; repeat?: RepeatInfo; capped?: true } {
  const unknown: string[] = [];
  const repeats: RepeatInfo[] = [];
  const over: Over = { hit: false };
  const tokens = parseSeq(markSameSpot(str), 0, null, unknown, over, repeats).tokens;
  // 맨 바깥 반복 중 펼친 길이가 가장 긴 것 (같으면 앞의 것)
  const repeat = repeats.reduce<RepeatInfo | undefined>((best, r) => (!best || r.len * r.times > best.len * best.times ? r : best), undefined);
  return { tokens, unknown, ...(repeat ? { repeat } : {}), ...(over.hit ? { capped: true as const } : {}) };
}

const OPEN: Record<string, string> = { '(': ')', '[': ']', '{': '}', '*': '*', '（': '）' };

function parseSeq(
  str: string,
  pos: number,
  closer: string | null,
  unknown: string[],
  over: Over,
  /** 맨 바깥(closer === null) 반복만 모은다 */
  repeats?: RepeatInfo[],
): { tokens: StitchToken[]; pos: number; same?: boolean } {
  const tokens: StitchToken[] = [];
  let junk = '';
  /** 이 묶음 안 끝에 «한 코에» 가 있었다 */
  let groupSame = false;
  /** 다음 괄호 묶음 앞에 «한 코에» 가 있었다 */
  let pendingSame = false;
  /** 다음 코(또는 괄호 묶음)를 사슬 구멍에 떠 넣는다 */
  let pendingSpace = false;
  /** 방금 읽은 코를 구멍 묶음으로 표시한다 */
  const settleSpace = (from: number) => {
    if (!pendingSpace) return;
    intoSpace(tokens, from);
    pendingSpace = false;
  };
  const flushJunk = () => {
    const j = junk.trim();
    if (j) {
      const rest = j.replace(new RegExp(FILLER_RE.source, 'gi'), ' ').trim();
      // 경고에는 연결어를 지운 나머지가 아니라 원래 글을 그대로 보여준다
      if (rest && /[\p{L}]/u.test(rest)) unknown.push(j.replace(/^[\s,、;/·+&:]+|[\s,、;/·+&:]+$/g, ''));
    }
    junk = '';
  };

  while (pos < str.length) {
    const ch = str[pos];
    if (closer && ch === closer) {
      flushJunk();
      // «(짧은뜨기 3코 사슬 구멍에)»: 묶음 끝에 붙으면 묶음 전체를 한 구멍에
      if (pendingSpace) {
        intoSpace(tokens, 0);
        pendingSpace = false;
      }
      return groupSame ? { tokens, pos: pos + 1, same: true } : { tokens, pos: pos + 1 };
    }

    if (ch === SPACE_MARK) {
      flushJunk();
      pendingSpace = true;
      pos++;
      continue;
    }

    if (ch === SAME_MARK) {
      flushJunk();
      if (closer) groupSame = true;
      else pendingSame = true;
      pos++;
      continue;
    }

    if (OPEN[ch] && !(ch === '*' && closer === '*')) {
      flushJunk();
      const inner = parseSeq(str, pos + 1, OPEN[ch], unknown, over);
      pos = inner.pos;
      if (inner.same || pendingSame) {
        // 묶음의 첫 코만 자리를 쓰고 나머지는 같은 자리에
        let first = true;
        for (const t of inner.tokens) {
          if (!STITCHES[t.sym].counted) continue;
          if (first) first = false;
          else t.same = true;
        }
      }
      pendingSame = false;
      if (pendingSpace) {
        intoSpace(inner.tokens, 0);
        pendingSpace = false;
      }
      const rm = str.slice(pos).match(REPEAT_RE);
      let times = 1;
      if (rm) {
        times = Math.min(parseInt(rm[1] ?? rm[2], 10), 200);
        pos += rm[0].length;
      }
      if (inner.tokens.length) {
        const fit = Math.floor((MAX_ROUND_TOKENS - tokens.length) / inner.tokens.length);
        if (times > fit) {
          times = Math.max(0, fit);
          over.hit = true;
        }
      }
      if (repeats && times > 1 && inner.tokens.length) repeats.push({ start: tokens.length, len: inner.tokens.length, times });
      for (let t = 0; t < times; t++) tokens.push(...inner.tokens.map((x) => ({ ...x })));
      continue;
    }

    const rest = str.slice(pos);

    // «이랑뜨기» (일본식 책의 すじ編み) = 뒷이랑 짧은뜨기
    const ir = rest.match(IRANG_RE);
    if (ir) {
      flushJunk();
      pos += ir[0].length;
      let n = 1;
      const na = str.slice(pos).match(NUM_AFTER_RE);
      if (na) {
        n = parseInt(na[1], 10);
        pos += na[0].length;
      }
      const from = tokens.length;
      pushN(tokens, over, 'sc', n, 'back');
      settleSpace(from);
      continue;
    }

    const sm = matchStitch(str, pos);
    if (sm) {
      flushJunk();
      pos += sm.len;
      let n = 1;
      const na = str.slice(pos).match(NUM_AFTER_RE);
      if (na) {
        n = parseInt(na[1], 10);
        pos += na[0].length;
      }
      const from = tokens.length;
      pushN(tokens, over, sm.sym, n, sm.loop);
      // «사슬 구멍에 사슬 3» 처럼 사슬만 오면 구멍 표시는 다음 코까지 남긴다
      if (STITCHES[sm.sym].counted) settleSpace(from);
      continue;
    }

    // "6코 짧은뜨기" 처럼 숫자가 앞에 오는 표기
    const nb = rest.match(NUM_BEFORE_RE);
    if (nb) {
      const after = rest.slice(nb[0].length).match(STITCH_RE());
      if (after) {
        flushJunk();
        const sym = lookupAlias(after[2]);
        const n = parseInt(nb[1], 10);
        const from = tokens.length;
        pushN(tokens, over, sym, n, loopOf(after[1]));
        if (sym && STITCHES[sym]?.counted) settleSpace(from);
        pos += nb[0].length + after[0].length;
        continue;
      }
    }

    junk += ch;
    pos++;
  }
  flushJunk();
  return { tokens, pos };
}

function loopOf(mod: string | undefined): LoopMod | undefined {
  if (!mod) return undefined;
  return mod.startsWith('뒷') ? 'back' : 'front';
}

/**
 * 뒷이랑 · 앞이랑 짧은뜨기는 팔레트에 따로 있는 기호(sc_blo · sc_flo)로 읽는다 — 글로 되돌려도 같은 기호 (목업 1).
 * 다른 뜨기의 뒷이랑 · 앞이랑은 꾸밈(loop)으로 남는다.
 */
export function foldLoop(sym: StitchId, loop?: LoopMod): { sym: StitchId; loop?: LoopMod } {
  if (sym === 'sc' && loop) return { sym: loop === 'back' ? 'sc_blo' : 'sc_flo' };
  return loop ? { sym, loop } : { sym };
}

function pushN(tokens: StitchToken[], over: Over, sym: StitchId | null, n: number, loop?: LoopMod): void {
  if (!sym || !STITCHES[sym]) return;
  const room = MAX_ROUND_TOKENS - tokens.length;
  if (n > room) over.hit = true;
  const cap = Math.max(0, Math.min(n, 500, room));
  for (let i = 0; i < cap; i++) tokens.push(foldLoop(sym, loop));
}

/** 기호 보기(문의 #40) 한 줄 조각 — 뜨기 이름 · 기호는 sym, 나머지는 원문 글자 그대로 */
export type LineSegment =
  | { kind: 'text'; text: string }
  | { kind: 'round'; text: string }
  | { kind: 'count'; text: string }
  | { kind: 'start'; text: string }
  /** «#» · «//» 메모 줄 — 기호가 없는 동작을 적는 곳이라 눈에 띄게 보인다 (문의 #70) */
  | { kind: 'memo'; text: string }
  | { kind: 'sym'; text: string; sym: StitchId; loop?: LoopMod };

/** 서술형 한 줄을 기호 보기 조각으로 나눈다 (시작 줄 · 메모 줄은 글자 그대로) */
export function symbolSegments(line: string): LineSegment[] {
  const trimmed = line.trim();
  if (!trimmed) return [];
  if (START_RE.test(line)) return [{ kind: 'start', text: trimmed }];
  if (isMemoLine(trimmed)) return [{ kind: 'memo', text: trimmed }];
  const out: LineSegment[] = [];
  let body = trimmed;
  const pm = body.match(ROUND_PREFIX_RE);
  if (pm) {
    out.push({ kind: 'round', text: pm[0].trim() });
    body = body.slice(pm[0].length);
  }
  let tail = '';
  const em = body.match(EXPECT_TAIL_RE);
  if (em) {
    tail = body.slice(em.index).trim();
    body = body.slice(0, em.index);
  }
  let text = '';
  const flush = () => {
    if (text) out.push({ kind: 'text', text });
    text = '';
  };
  let pos = 0;
  const spaceAt = new RegExp(SPACE_RE.source, 'y');
  while (pos < body.length) {
    // «사슬 구멍에» 의 «사슬» 은 사슬뜨기가 아니라 글자 그대로
    spaceAt.lastIndex = pos;
    const sp = spaceAt.exec(body);
    if (sp) {
      text += sp[0];
      pos += sp[0].length;
      continue;
    }
    const ir = body.slice(pos).match(IRANG_RE);
    if (ir) {
      flush();
      out.push({ kind: 'sym', text: ir[0], sym: 'sc_blo' });
      pos += ir[0].length;
      continue;
    }
    const m = matchStitch(body, pos);
    if (m) {
      flush();
      out.push({ kind: 'sym', text: body.slice(pos, pos + m.len), ...foldLoop(m.sym, m.loop) });
      pos += m.len;
      continue;
    }
    text += body[pos];
    pos++;
  }
  flush();
  if (tail) out.push({ kind: 'count', text: tail });
  return out;
}

/** «#» · «//» 로 시작하는 메모 줄인지 */
export function isMemoLine(line: string): boolean {
  const t = line.trim();
  return t.startsWith('#') || t.startsWith('//');
}

/** 메모 줄 내용만 (앞의 «#» · «//» 를 뗀다) — 도안 저장 · 인쇄에 따로 싣는다 (문의 #70) */
export function memoLines(text: string): string[] {
  return (text || '')
    .split('\n')
    .filter(isMemoLine)
    .map((l) => l.trim().replace(/^(?:#+|\/\/+)\s*/, ''))
    .filter(Boolean);
}
