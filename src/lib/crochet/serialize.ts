import { SAME_SPOT_WHOLE, STITCHES } from './stitches';
import { stitchCount } from './validate';
import type { PatternStart, StitchToken } from './types';

// 구조화된 도안 → 서술형 텍스트 (parsePattern 과 왕복 가능해야 한다)

const tokenKey = (t: StitchToken) => `${t.sym}${t.loop ? ':' + t.loop : ''}${t.space ? '@' : ''}`;

/** 서술형 도안에서 흔히 쓰는 짧은 표기 */
const TEXT_NAME: Partial<Record<StitchToken['sym'], string>> = { inc: '늘리기', dec: '줄이기', inc3: '3코 늘리기' };

/** 서술형 도안에 넣을 뜨기 이름 (팔레트 기호를 눌러 글에 넣을 때도 쓴다) */
export function stitchWord(t: StitchToken): string {
  const prefix = t.loop === 'back' ? '뒷이랑 ' : t.loop === 'front' ? '앞이랑 ' : '';
  return prefix + (TEXT_NAME[t.sym] ?? STITCHES[t.sym].name);
}

/** 늘리기/줄이기는 "번", 나머지는 "코"로 센다 */
function unitFor(t: StitchToken): string {
  return STITCHES[t.sym].produce !== 1 || STITCHES[t.sym].consume !== 1 ? '번' : '코';
}

function runLength(tokens: StitchToken[], bare = false): string {
  return runLengthUnits(unitsOf(tokens), bare);
}

/** 한 자리 묶음 — 코 하나와 그 뒤 같은 자리(same)에 뜬 코들 */
interface Unit {
  key: string;
  toks: StitchToken[];
}

const plain = (t: StitchToken): StitchToken => ({ sym: t.sym, ...(t.loop ? { loop: t.loop } : {}) });

function unitsOf(tokens: StitchToken[]): Unit[] {
  const units: Unit[] = [];
  for (const t of tokens) {
    const last = units[units.length - 1];
    if (t.same && last) last.toks.push(t);
    else units.push({ key: '', toks: [t] });
  }
  for (const u of units) u.key = u.toks.map(tokenKey).join('+');
  return units;
}

function unitText(u: Unit, n: number, bare: boolean): string {
  if (u.toks[0].space) {
    // «사슬 구멍에 짧은뜨기 3» · «사슬 구멍에 (한길긴뜨기 2, 사슬 2, 한길긴뜨기 2)»
    const toks = u.toks.map(plain);
    const one = toks.every((t) => tokenKey(t) === tokenKey(toks[0]));
    const inner = one ? `${stitchWord(toks[0])} ${toks.length}${bare ? '' : unitFor(toks[0])}` : `(${runLength(toks, true)})`;
    const text = `사슬 구멍에 ${inner}`;
    return n > 1 ? `(${text}) x ${n}` : text;
  }
  if (u.toks.length === 1) {
    const t = u.toks[0];
    return bare ? `${stitchWord(t)} ${n}` : `${stitchWord(t)} ${n}${unitFor(t)}`;
  }
  // «(한길긴뜨기 1, 앞걸어뜨기 1 한 코에)»
  const group = `(${runLength(u.toks.map(plain), true)} 한 코에)`;
  return n > 1 ? `${group} x ${n}` : group;
}

function runLengthUnits(units: Unit[], bare = false): string {
  const groups: { u: Unit; n: number }[] = [];
  for (const u of units) {
    const last = groups[groups.length - 1];
    if (last && last.u.key === u.key) last.n++;
    else groups.push({ u, n: 1 });
  }
  return groups.map((g) => unitText(g.u, g.n, bare)).join(', ');
}

/** 단 전체가 같은 단위의 반복이면 "(짧은뜨기 2, 늘리기 1) x 6" 형태로 묶는다 (periodic: 묶었는지) */
function describeUnits(units: Unit[]): { text: string; periodic: boolean } {
  const n = units.length;
  if (n === 0) return { text: '', periodic: false };
  const keys = units.map((u) => u.key);
  if (keys.every((k) => k === keys[0])) return { text: runLengthUnits(units), periodic: units[0].toks.length > 1 };

  for (let u = 2; u <= n / 2; u++) {
    if (n % u !== 0) continue;
    let periodic = true;
    for (let i = u; i < n && periodic; i++) if (keys[i] !== keys[i % u]) periodic = false;
    if (periodic) return { text: `(${runLengthUnits(units.slice(0, u), true)}) x ${n / u}`, periodic: true };
  }
  return { text: runLengthUnits(units), periodic: false };
}

export function describeTokens(tokens: StitchToken[]): string {
  return describeUnits(unitsOf(tokens)).text;
}

/**
 * 기둥포함 단 — 첫 코(기둥)를 보통 코로 놓고 적은 뒤 앞에 «기둥포함» 을 붙인다 (적힌 콧수가 같아 첫 코가 기둥이 된다, 문의 #75)
 *  · 기둥과 같은 자리 코가 늘리기의 나머지면 «한길긴뜨기 늘리기» 처럼 늘리기 하나로 (예전 표기)
 *  · 그게 반복으로 안 묶이고 «(한길 1, 앞걸어 1 한 코에)» 로 묶이면 그쪽
 *  · 둘 다 안 묶이면 기둥을 뺀 나머지만 적는다 (기둥 1코를 더해 읽는다)
 */
function describeRound(tokens: StitchToken[]): string {
  if (!tokens[0]?.standing) return describeTokens(tokens);
  const head = plain(tokens[0]);
  const units = unitsOf([head, ...tokens.slice(1)]);
  const first = units[0];
  const wholeSym = first.toks.length === 2 ? SAME_SPOT_WHOLE[first.toks[1].sym] : undefined;
  if (wholeSym) {
    const asInc = { sym: wholeSym, ...(first.toks[1].loop ? { loop: first.toks[1].loop } : {}) };
    const inc = describeUnits(unitsOf([asInc, ...tokens.slice(2)]));
    const grouped = describeUnits(units);
    if (inc.periodic || !grouped.periodic) return `기둥포함 ${inc.text}`;
    return `기둥포함 ${grouped.text}`;
  }
  const whole = describeUnits(units);
  if (whole.periodic || first.toks.length > 1) return `기둥포함 ${whole.text}`;
  return `기둥포함 ${describeTokens(tokens.slice(1))}`.trim();
}

export interface SerializableRound {
  tokens: StitchToken[];
  /** 둘레뜨기에서 이 단만 정한 시작 자리 — «2단 (5코째부터): …» */
  from?: number;
  /** 단 앞 빼뜨기로 옮긴 코 수 — «3단: 빼뜨기 2코로 이동, …» */
  moveBy?: number;
  leave?: number;
}

/** 시작 줄의 기본 단 시작 자리 «, 오른쪽에서 9코째부터» (1 = 오른쪽 끝이면 적지 않는다) */
export function startFromText(from: number | undefined): string {
  return from != null && from > 1 ? `, 오른쪽에서 ${from}코째부터` : '';
}

/** 시작 줄 — «시작: 사슬 12코 원형코, 오른쪽에서 9코째부터» 처럼 */
export function startLine(start: PatternStart): string {
  if (start.type === 'magic') return start.ring === 'joined' ? '시작: 원형뜨기' : '시작: 매직링';
  if (start.type === 'chain') return `시작: 사슬 ${start.chains}코${start.closed ? ' 원형코' : ''}${startFromText(start.from)}`;
  if (start.type === 'join') {
    const names = (start.join?.names ?? ['다리']).join(' + ');
    return `시작: ${start.join?.loose ? '' : '다리 '}잇기 (${names}${start.chains ? `, 사슬 ${start.chains}` : ''})`;
  }
  return '';
}

export function serializePattern(start: PatternStart, rounds: SerializableRound[]): string {
  const lines: string[] = [];
  const head = startLine(start);
  if (head) lines.push(head);

  lines.push(...serializeRounds(rounds, 1));
  return lines.join('\n');
}

/** 단 줄들 — 연속으로 같은 단은 "4~8단" 으로 묶는다. first 는 첫 단의 번호 */
export function serializeRounds(rounds: SerializableRound[], first: number): string[] {
  const lines: string[] = [];
  let i = 0;
  while (i < rounds.length) {
    const desc = describeRound(rounds[i].tokens);
    const at = rounds[i].from;
    let j = i;
    const mv = rounds[i].moveBy;
    while (j + 1 < rounds.length && rounds[j + 1].from === at && rounds[j + 1].moveBy === mv && rounds[j + 1].leave === rounds[i].leave && describeRound(rounds[j + 1].tokens) === desc) j++;
    const label = (j > i ? `${first + i}~${first + j}단` : `${first + i}단`) + (at != null ? ` (${at}코째부터)` : '');
    lines.push(`${label}: ${mv ? `빼뜨기 ${mv}코로 이동, ` : ''}${desc}${rounds[i].leave ? `, ${rounds[i].leave}코 남기고 돌아서기` : ''} (${stitchCount(rounds[i].tokens)}코)`);
    i = j + 1;
  }
  return lines;
}
