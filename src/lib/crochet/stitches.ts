import type { StitchId, StitchToken } from './types';

export interface StitchInfo {
  name: string;
  short: string;
  label: string;
  consume: number;
  produce: number;
  height: number;
  counted: boolean;
}

// 코바늘 기호 카탈로그 (JIS / 한국식 기호 도안 기준)
//
// consume : 이전 단에서 소비하는 코 수 (뜨개 들어가는 자리 수)
// produce : 이번 단에 새로 생기는 코 수 (다음 단이 떠 들어갈 코 수)
// height  : 기둥 사슬 높이 (사슬 몇 코로 올라가는지) — 단 시작 기둥코 계산에 사용
// counted : 단 콧수 합계에 포함되는지 (사슬·빼뜨기는 구조용이라 제외)

export const STITCHES: Record<StitchId, StitchInfo> = {
  ch:     { name: '사슬뜨기',           short: '사슬',   label: '○',  consume: 0, produce: 1, height: 1, counted: false },
  sl:     { name: '빼뜨기',             short: '빼뜨기', label: '●',  consume: 1, produce: 1, height: 0, counted: false },
  sc:     { name: '짧은뜨기',           short: '짧은',   label: '×',  consume: 1, produce: 1, height: 1, counted: true },
  hdc:    { name: '긴뜨기',             short: '긴',     label: 'T',  consume: 1, produce: 1, height: 2, counted: true },
  dc:     { name: '한길긴뜨기',         short: '한길',   label: 'Ŧ',  consume: 1, produce: 1, height: 3, counted: true },
  tr:     { name: '두길긴뜨기',         short: '두길',   label: 'Ŧ̶',  consume: 1, produce: 1, height: 4, counted: true },
  inc:    { name: '짧은뜨기 늘리기',    short: '늘리기', label: '∨',  consume: 1, produce: 2, height: 1, counted: true },
  inc3:   { name: '짧은뜨기 3코 늘리기', short: '3코늘',  label: 'W',  consume: 1, produce: 3, height: 1, counted: true },
  dec:    { name: '짧은뜨기 줄이기',    short: '줄이기', label: '∧',  consume: 2, produce: 1, height: 1, counted: true },
  hdc_inc:{ name: '긴뜨기 늘리기',      short: '긴늘',   label: 'T∨', consume: 1, produce: 2, height: 2, counted: true },
  hdc_dec:{ name: '긴뜨기 줄이기',      short: '긴줄',   label: 'T∧', consume: 2, produce: 1, height: 2, counted: true },
  dc_inc: { name: '한길긴뜨기 늘리기',  short: '한길늘', label: 'Ŧ∨', consume: 1, produce: 2, height: 3, counted: true },
  dc_dec: { name: '한길긴뜨기 줄이기',  short: '한길줄', label: 'Ŧ∧', consume: 2, produce: 1, height: 3, counted: true },
  // 12-14 형진님 요청으로 추가 (기본 뜨기 표 · 동그라미 · 체크 표시)
  dc_inc3:  { name: '한길긴뜨기 2코 늘려뜨기',  short: '한길3늘', label: 'ŦW',  consume: 1, produce: 3, height: 3, counted: true },
  dc3tog:   { name: '한길긴뜨기 3코 모아뜨기',  short: '한길3모', label: 'Ŧ∧3', consume: 3, produce: 1, height: 3, counted: true },
  rsc:      { name: '되돌아 짧은뜨기',          short: '되돌아',  label: '×̃',  consume: 1, produce: 1, height: 1, counted: true },
  fpdc:     { name: '한길긴뜨기 앞걸어뜨기',    short: '앞걸어',  label: 'Ŧ앞', consume: 1, produce: 1, height: 3, counted: true },
  bpdc:     { name: '한길긴뜨기 뒤걸어뜨기',    short: '뒤걸어',  label: 'Ŧ뒤', consume: 1, produce: 1, height: 3, counted: true },
  // 구슬뜨기 · 팝콘뜨기: 한 자리에 여러 코를 떠서 1코로 모은다
  hdc_bob3: { name: '긴뜨기 3코 구슬뜨기',      short: '긴구슬3', label: '◯T3', consume: 1, produce: 1, height: 2, counted: true },
  dc_bob3:  { name: '한길긴뜨기 3코 구슬뜨기',  short: '한길구슬3', label: '◯Ŧ3', consume: 1, produce: 1, height: 3, counted: true },
  dc_bob5:  { name: '한길긴뜨기 5코 구슬뜨기',  short: '한길구슬5', label: '◯Ŧ5', consume: 1, produce: 1, height: 3, counted: true },
  hdc_pop4: { name: '긴뜨기 4코 팝콘뜨기',      short: '긴팝콘4', label: '⬭T4', consume: 1, produce: 1, height: 2, counted: true },
  hdc_pop5: { name: '긴뜨기 5코 팝콘뜨기',      short: '긴팝콘5', label: '⬭T5', consume: 1, produce: 1, height: 2, counted: true },
  dc_pop5:  { name: '한길긴뜨기 5코 팝콘뜨기',  short: '한길팝콘5', label: '⬭Ŧ5', consume: 1, produce: 1, height: 3, counted: true },
};

/** 팔레트 · 작성법 표의 기호 분류 */
export interface StitchGroup {
  id: string;
  title: string;
  syms: StitchId[];
}

export const STITCH_GROUPS: StitchGroup[] = [
  { id: 'basic', title: '기본', syms: ['sc', 'hdc', 'dc', 'tr', 'ch', 'sl', 'rsc'] },
  { id: 'incdec', title: '늘리기 · 줄이기', syms: ['inc', 'inc3', 'dec', 'hdc_inc', 'hdc_dec', 'dc_inc', 'dc_inc3', 'dc_dec', 'dc3tog'] },
  { id: 'cluster', title: '구슬 · 팝콘', syms: ['hdc_bob3', 'dc_bob3', 'dc_bob5', 'hdc_pop4', 'hdc_pop5', 'dc_pop5'] },
  { id: 'post', title: '걸어뜨기', syms: ['fpdc', 'bpdc'] },
];

/** 전체 기호 (분류 순서) */
export const ALL_SYMS: StitchId[] = STITCH_GROUPS.flatMap((g) => g.syms);

/**
 * 도안 기호를 클릭할 때 바뀌는 순서 — 같은 순환 안에서만 돈다.
 * 기본 · 늘리기 · 줄이기는 예전 순서를 그대로 두고(짧은 → 늘리기 → 줄이기 …) 새 기호를 끝에 붙인다.
 */
const CYCLES: StitchId[][] = [
  ['sc', 'inc', 'dec', 'hdc', 'hdc_inc', 'dc', 'dc_inc', 'inc3', 'hdc_dec', 'dc_dec', 'tr', 'ch', 'sl', 'dc_inc3', 'dc3tog', 'rsc'],
  STITCH_GROUPS[2].syms,
  STITCH_GROUPS[3].syms,
];

export function nextStitch(sym: StitchId): StitchId {
  const cycle = CYCLES.find((c) => c.includes(sym)) ?? CYCLES[0];
  return cycle[(cycle.indexOf(sym) + 1) % cycle.length];
}

/** 팔레트 · 표에서 기호 세로 길이 (기둥 높이에 맞춰) */
export function glyphHeight(sym: StitchId, small = false): number {
  const h = [16, 16, 18, 20, 22][STITCHES[sym].height] ?? 18;
  return small ? h - 2 : h;
}

// 서술형 텍스트 → 기호 키. 긴 이름부터 매칭해야 '짧은뜨기 늘리기'가 '짧은뜨기'로 잘못 잡히지 않는다.
// 공백을 제거한 문자열 기준으로 비교한다.
const ALIASES: [string, StitchId][] = [
  // «1길 · 2길» 표기 (일본식 책) — 12-14
  ['2길긴뜨기', 'tr'], ['1길긴뜨기', 'dc'],
  ['1길긴뜨기1코늘려뜨기', 'dc_inc'], ['1길긴뜨기늘려뜨기', 'dc_inc'], ['한길긴뜨기1코늘려뜨기', 'dc_inc'],
  ['1길긴뜨기2코모아뜨기', 'dc_dec'], ['1길긴뜨기모아뜨기', 'dc_dec'],
  ['짧은뜨기1코늘려뜨기', 'inc'], ['짧은뜨기2코늘려뜨기', 'inc3'],
  ['한길긴뜨기2코늘려뜨기', 'dc_inc3'], ['1길긴뜨기2코늘려뜨기', 'dc_inc3'], ['한길긴뜨기3코넣어뜨기', 'dc_inc3'], ['1길긴뜨기3코넣어뜨기', 'dc_inc3'],
  ['한길긴뜨기3코모아뜨기', 'dc3tog'], ['1길긴뜨기3코모아뜨기', 'dc3tog'],
  ['되돌아짧은뜨기', 'rsc'], ['되돌아뜨기', 'rsc'],
  ['한길긴뜨기앞걸어뜨기', 'fpdc'], ['1길긴뜨기앞걸어뜨기', 'fpdc'], ['앞걸어뜨기', 'fpdc'],
  ['한길긴뜨기뒤걸어뜨기', 'bpdc'], ['1길긴뜨기뒤걸어뜨기', 'bpdc'], ['뒤걸어뜨기', 'bpdc'],
  ['긴뜨기3코구슬뜨기', 'hdc_bob3'],
  ['한길긴뜨기3코구슬뜨기', 'dc_bob3'], ['1길긴뜨기3코구슬뜨기', 'dc_bob3'],
  ['한길긴뜨기5코구슬뜨기', 'dc_bob5'], ['1길긴뜨기5코구슬뜨기', 'dc_bob5'],
  ['긴뜨기4코팝콘뜨기', 'hdc_pop4'], ['긴뜨기5코팝콘뜨기', 'hdc_pop5'],
  ['한길긴뜨기5코팝콘뜨기', 'dc_pop5'], ['1길긴뜨기5코팝콘뜨기', 'dc_pop5'],
  ['짧은뜨기3코늘리기', 'inc3'], ['3코늘리기', 'inc3'], ['짧은3코늘리기', 'inc3'],
  ['한길긴뜨기늘리기', 'dc_inc'], ['한길긴늘리기', 'dc_inc'],
  ['한길긴뜨기줄이기', 'dc_dec'], ['한길긴뜨기모아뜨기', 'dc_dec'], ['한길긴뜨기2코모아뜨기', 'dc_dec'],
  ['긴뜨기늘리기', 'hdc_inc'], ['긴늘리기', 'hdc_inc'],
  ['긴뜨기줄이기', 'hdc_dec'], ['긴뜨기모아뜨기', 'hdc_dec'], ['긴뜨기2코모아뜨기', 'hdc_dec'],
  ['짧은뜨기늘리기', 'inc'], ['짧은늘리기', 'inc'], ['늘리기', 'inc'], ['늘림', 'inc'], ['inc', 'inc'],
  ['짧은뜨기2코모아뜨기', 'dec'], ['짧은뜨기모아뜨기', 'dec'], ['짧은뜨기줄이기', 'dec'],
  ['2코모아뜨기', 'dec'], ['모아뜨기', 'dec'], ['코줄이기', 'dec'], ['줄이기', 'dec'], ['줄임', 'dec'], ['dec', 'dec'],
  ['두길긴뜨기', 'tr'], ['tr', 'tr'],
  ['한길긴뜨기', 'dc'], ['dc', 'dc'],
  ['긴뜨기', 'hdc'], ['hdc', 'hdc'],
  ['짧은뜨기', 'sc'], ['짧은', 'sc'], ['sc', 'sc'],
  ['사슬뜨기', 'ch'], ['사슬', 'ch'], ['ch', 'ch'],
  ['빼뜨기', 'sl'], ['빼기', 'sl'], ['sl', 'sl'], ['slst', 'sl'],
];
ALIASES.sort((a, b) => b[0].length - a[0].length);

export function aliasPattern(): string {
  // 정규식 alternation (공백 허용: 글자 사이 \s*)
  return ALIASES.map(([a]) => a.split('').map(escapeRe).join('\\s*')).join('|');
}

export function lookupAlias(word: string): StitchId | null {
  const w = word.replace(/\s+/g, '').toLowerCase();
  for (const [a, sym] of ALIASES) if (a === w) return sym;
  return null;
}

/** 서술형에서 이 기호로 읽히는 이름들 (작성법 매뉴얼용, 긴 이름부터) */
export function aliasesOf(sym: StitchId): string[] {
  return ALIASES.filter(([, s]) => s === sym).map(([a]) => a);
}

function escapeRe(c: string): string {
  return c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 단 시작 기둥 사슬 수: 단의 주된(첫 번째로 뜨는 본) 코 높이를 따른다.
export function turningChainsFor(tokens: StitchToken[]): number {
  const first = tokens.find((t) => STITCHES[t.sym].counted);
  return first ? STITCHES[first.sym].height : 1;
}
