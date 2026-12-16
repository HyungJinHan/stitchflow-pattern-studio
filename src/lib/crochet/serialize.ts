import { SAME_SPOT_WHOLE, STITCHES } from './stitches';
import { stitchCount } from './validate';
import type { PatternStart, StitchToken } from './types';

// 구조화된 도안 → 서술형 텍스트 (parsePattern 과 왕복 가능해야 한다)

const tokenKey = (t: StitchToken) => `${t.sym}${t.loop ? ':' + t.loop : ''}`;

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
  const groups: { t: StitchToken; n: number }[] = [];
  for (const t of tokens) {
    const last = groups[groups.length - 1];
    if (last && tokenKey(last.t) === tokenKey(t)) last.n++;
    else groups.push({ t, n: 1 });
  }
  return groups
    .map((g) => (bare ? `${stitchWord(g.t)} ${g.n}` : `${stitchWord(g.t)} ${g.n}${unitFor(g.t)}`))
    .join(', ');
}

/** 단 전체가 같은 단위의 반복이면 "(짧은뜨기 2, 늘리기 1) x 6" 형태로 묶는다 */
export function describeTokens(tokens: StitchToken[]): string {
  const n = tokens.length;
  if (n === 0) return '';
  const keys = tokens.map(tokenKey);
  if (keys.every((k) => k === keys[0])) return runLength(tokens);

  for (let u = 2; u <= n / 2; u++) {
    if (n % u !== 0) continue;
    let periodic = true;
    for (let i = u; i < n && periodic; i++) if (keys[i] !== keys[i % u]) periodic = false;
    if (periodic) return `(${runLength(tokens.slice(0, u), true)}) x ${n / u}`;
  }
  return runLength(tokens);
}

/** 기둥포함 단은 기둥을 뺀 나머지를 적고 앞에 «기둥포함» 을 붙인다 (문의 #75) */
/** 늘리기 단의 기둥포함(기둥 + 같은 자리 코)은 다시 첫 늘리기 하나로 적는다 */
/** 첫 코가 기둥인 단이 반복으로 묶이면 «기둥포함 ( … ) x N» — 적힌 콧수가 같아 첫 코가 기둥이 된다 */
function describeRound(tokens: StitchToken[]): string {
  if (!tokens[0]?.standing) return describeTokens(tokens);
  const same = tokens[1]?.same ? SAME_SPOT_WHOLE[tokens[1].sym] : undefined;
  if (same) return `기둥포함 ${describeTokens([{ sym: same, ...(tokens[1].loop ? { loop: tokens[1].loop } : {}) }, ...tokens.slice(2)])}`.trim();
  const whole = describeTokens([{ sym: tokens[0].sym }, ...tokens.slice(1)]);
  if (whole.startsWith('(')) return `기둥포함 ${whole}`;
  return `기둥포함 ${describeTokens(tokens.slice(1))}`.trim();
}

export interface SerializableRound {
  tokens: StitchToken[];
}

export function serializePattern(start: PatternStart, rounds: SerializableRound[]): string {
  const lines: string[] = [];
  if (start.type === 'magic') lines.push(start.ring === 'joined' ? '시작: 원형뜨기' : '시작: 매직링');
  else if (start.type === 'chain') lines.push(`시작: 사슬 ${start.chains}코`);
  else if (start.type === 'join') {
    const names = (start.join?.names ?? ['다리']).join(' + ');
    lines.push(`시작: 다리 잇기 (${names}${start.chains ? `, 사슬 ${start.chains}` : ''})`);
  }

  lines.push(...serializeRounds(rounds, 1));
  return lines.join('\n');
}

/** 단 줄들 — 연속으로 같은 단은 "4~8단" 으로 묶는다. first 는 첫 단의 번호 */
export function serializeRounds(rounds: SerializableRound[], first: number): string[] {
  const lines: string[] = [];
  let i = 0;
  while (i < rounds.length) {
    const desc = describeRound(rounds[i].tokens);
    let j = i;
    while (j + 1 < rounds.length && describeRound(rounds[j + 1].tokens) === desc) j++;
    const label = j > i ? `${first + i}~${first + j}단` : `${first + i}단`;
    lines.push(`${label}: ${desc} (${stitchCount(rounds[i].tokens)}코)`);
    i = j + 1;
  }
  return lines;
}
