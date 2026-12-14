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
};

// 팔레트/클릭 순환 순서
export const SYM_ORDER: StitchId[] = ['sc', 'inc', 'dec', 'hdc', 'hdc_inc', 'dc', 'dc_inc', 'inc3', 'hdc_dec', 'dc_dec', 'tr', 'ch', 'sl'];

// 서술형 텍스트 → 기호 키. 긴 이름부터 매칭해야 '짧은뜨기 늘리기'가 '짧은뜨기'로 잘못 잡히지 않는다.
// 공백을 제거한 문자열 기준으로 비교한다.
const ALIASES: [string, StitchId][] = [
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
