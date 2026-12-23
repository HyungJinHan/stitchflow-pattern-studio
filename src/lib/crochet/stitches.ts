import type { BuiltinId, CustomId, StitchId, StitchToken } from './types';

export interface StitchInfo {
  name: string;
  short: string;
  label: string;
  consume: number;
  produce: number;
  height: number;
  counted: boolean;
  /** 코 안에 생기는 사슬 공간 수 (콧수에는 안 들어가고 «+ 사슬 N» 으로 따로 센다) */
  spaces?: number;
  /** 기둥이 들어 있는 내 기호 — 이 코로 시작하는 단은 기둥 사슬을 따로 붙이지 않는다 (문의 #261) */
  standing?: boolean;
}

// 코바늘 기호 카탈로그 (JIS / 한국식 기호 도안 기준)
//
// consume : 이전 단에서 소비하는 코 수 (뜨개 들어가는 자리 수)
// produce : 이번 단에 새로 생기는 코 수 (다음 단이 떠 들어갈 코 수)
// height  : 기둥 사슬 높이 (사슬 몇 코로 올라가는지) — 단 시작 기둥코 계산에 사용
// counted : 단 콧수 합계에 포함되는지 (사슬·빼뜨기는 구조용이라 제외)
// spaces  : 코 안의 사슬 공간 (사슬 조개뜨기 가운데 사슬 1 처럼)

/** 앱 기호 + 등록된 내 기호 (registerCustomEntries 가 «u_…» 칸을 채운다) */
export const STITCHES: Record<StitchId, StitchInfo> = {
  ch:     { name: '사슬뜨기',           short: '사슬',   label: '○',  consume: 0, produce: 1, height: 1, counted: false },
  sl:     { name: '빼뜨기',             short: '빼뜨기', label: '●',  consume: 1, produce: 1, height: 0, counted: false },
  sc:     { name: '짧은뜨기',           short: '짧은',   label: '×',  consume: 1, produce: 1, height: 1, counted: true },
  hdc:    { name: '긴뜨기',             short: '긴',     label: 'T',  consume: 1, produce: 1, height: 2, counted: true },
  dc:     { name: '한길긴뜨기',         short: '한길',   label: 'Ŧ',  consume: 1, produce: 1, height: 3, counted: true },
  // 이랑뜨기 (아래 · 위) — 12-21 형진님이 보낸 기호표 기준: × 아래 · 위에 곧은 선 (글로는 뒷이랑 · 앞이랑 짧은뜨기)
  sc_blo: { name: '뒷이랑 짧은뜨기',     short: '이랑 아래', label: '×̲',  consume: 1, produce: 1, height: 1, counted: true },
  sc_flo: { name: '앞이랑 짧은뜨기',     short: '이랑 위', label: '×̄',  consume: 1, produce: 1, height: 1, counted: true },
  // 12-21 형진님 기호표에 있는데 앱에 없던 기호
  sc_twist: { name: '바늘 돌려 짧은뜨기',      short: '돌려짧은', label: '×ℓ',  consume: 1, produce: 1, height: 1, counted: true },
  sc_loop:  { name: '짧은 링뜨기',             short: '링뜨기',   label: '(×)', consume: 1, produce: 1, height: 1, counted: true },
  hdc_inc3: { name: '긴뜨기 3코 늘려뜨기',     short: '긴3늘',    label: 'TW',  consume: 1, produce: 3, height: 2, counted: true },
  hdc3tog:  { name: '긴뜨기 3코 모아뜨기',     short: '긴3모',    label: 'T∧3', consume: 3, produce: 1, height: 2, counted: true },
  hdc_x:    { name: '긴뜨기 교차뜨기',         short: '긴교차',   label: 'T✕',  consume: 2, produce: 2, height: 2, counted: true },
  fphdc:    { name: '긴뜨기 앞걸어뜨기',       short: '긴앞걸',   label: 'T앞', consume: 1, produce: 1, height: 2, counted: true },
  bphdc:    { name: '긴뜨기 뒤걸어뜨기',       short: '긴뒤걸',   label: 'T뒤', consume: 1, produce: 1, height: 2, counted: true },
  hdc_bob2: { name: '긴뜨기 2코 구슬뜨기',     short: '긴구슬2',  label: '◯T2', consume: 1, produce: 1, height: 2, counted: true },
  // 칠보뜨기: 사슬을 길게 빼서 짧은뜨기로 잠근 고리 — 사슬처럼 앞 단 자리를 쓰지 않는다
  sknot:    { name: '칠보뜨기',                short: '칠보',     label: '◊',   consume: 0, produce: 1, height: 3, counted: false },
  // 역Y뜨기: 아래 두 다리를 두 자리에 떠서 위에서 한 코로 (두길긴뜨기 높이)
  tr_ry:    { name: '역Y뜨기',                 short: '역Y',      label: 'λ',   consume: 2, produce: 1, height: 4, counted: true },
  fptr2tog: { name: '두길긴뜨기 앞걸어 2코 모아뜨기', short: '두길앞모', label: 'Ŧ̶앞∧', consume: 2, produce: 1, height: 4, counted: true },
  // 12-21 형진님 기호표 2차
  tr2tog:   { name: '두길긴뜨기 2코 모아뜨기',  short: '두길2모', label: 'Ŧ̶∧',  consume: 2, produce: 1, height: 4, counted: true },
  tr3tog:   { name: '두길긴뜨기 3코 모아뜨기',  short: '두길3모', label: 'Ŧ̶∧3', consume: 3, produce: 1, height: 4, counted: true },
  tr_inc:   { name: '두길긴뜨기 2코 늘려뜨기',  short: '두길늘',  label: 'Ŧ̶∨',  consume: 1, produce: 2, height: 4, counted: true },
  tr_inc3:  { name: '두길긴뜨기 3코 늘려뜨기',  short: '두길3늘', label: 'Ŧ̶W',  consume: 1, produce: 3, height: 4, counted: true },
  dc4tog:   { name: '한길긴뜨기 4코 모아뜨기',  short: '한길4모', label: 'Ŧ∧4', consume: 4, produce: 1, height: 3, counted: true },
  dc_blo:   { name: '한길긴뜨기 이랑뜨기',      short: '한길 이랑', label: 'Ŧ̲', consume: 1, produce: 1, height: 3, counted: true },
  bouillon: { name: '감아뜨기',                 short: '감아',    label: 'Ŧ@',  consume: 1, produce: 1, height: 3, counted: true },
  dtr:    { name: '세길긴뜨기',         short: '세길',   label: 'Ŧ≡', consume: 1, produce: 1, height: 5, counted: true },
  fpsc:   { name: '짧은뜨기 앞걸어뜨기', short: '짧은앞걸', label: '×앞', consume: 1, produce: 1, height: 1, counted: true },
  bpsc:   { name: '짧은뜨기 뒤걸어뜨기', short: '짧은뒤걸', label: '×뒤', consume: 1, produce: 1, height: 1, counted: true },
  fptr:   { name: '두길긴뜨기 앞걸어뜨기', short: '두길앞걸', label: 'Ŧ̶앞', consume: 1, produce: 1, height: 4, counted: true },
  bptr:   { name: '두길긴뜨기 뒤걸어뜨기', short: '두길뒤걸', label: 'Ŧ̶뒤', consume: 1, produce: 1, height: 4, counted: true },
  tr:     { name: '두길긴뜨기',         short: '두길',   label: 'Ŧ̶',  consume: 1, produce: 1, height: 4, counted: true },
  inc:    { name: '짧은뜨기 늘리기',    short: '늘리기', label: '∨',  consume: 1, produce: 2, height: 1, counted: true },
  inc3:   { name: '짧은뜨기 3코 늘리기', short: '3코늘',  label: 'W',  consume: 1, produce: 3, height: 1, counted: true },
  dec:    { name: '짧은뜨기 줄이기',    short: '줄이기', label: '∧',  consume: 2, produce: 1, height: 1, counted: true },
  // #37 (12-15): 짧은뜨기 3코 모아뜨기 — 3자리에 떠서 1코
  sc3tog: { name: '짧은뜨기 3코 모아뜨기', short: '3코모아', label: '∧3', consume: 3, produce: 1, height: 1, counted: true },
  hdc_inc:{ name: '긴뜨기 늘리기',      short: '긴늘',   label: 'T∨', consume: 1, produce: 2, height: 2, counted: true },
  hdc_dec:{ name: '긴뜨기 줄이기',      short: '긴줄',   label: 'T∧', consume: 2, produce: 1, height: 2, counted: true },
  dc_inc: { name: '한길긴뜨기 늘리기',  short: '한길늘', label: 'Ŧ∨', consume: 1, produce: 2, height: 3, counted: true },
  dc_dec: { name: '한길긴뜨기 줄이기',  short: '한길줄', label: 'Ŧ∧', consume: 2, produce: 1, height: 3, counted: true },
  // 12-14 형진님 요청으로 추가 (기본 뜨기 표 · 동그라미 · 체크 표시)
  dc_inc3:  { name: '한길긴뜨기 3코 늘려뜨기',  short: '한길3늘', label: 'ŦW',  consume: 1, produce: 3, height: 3, counted: true },
  dc3tog:   { name: '한길긴뜨기 3코 모아뜨기',  short: '한길3모', label: 'Ŧ∧3', consume: 3, produce: 1, height: 3, counted: true },
  rsc:      { name: '되돌아 짧은뜨기',          short: '되돌아',  label: '×̃',  consume: 1, produce: 1, height: 1, counted: true },
  fpdc:     { name: '한길긴뜨기 앞걸어뜨기',    short: '앞걸어',  label: 'Ŧ앞', consume: 1, produce: 1, height: 3, counted: true },
  bpdc:     { name: '한길긴뜨기 뒤걸어뜨기',    short: '뒤걸어',  label: 'Ŧ뒤', consume: 1, produce: 1, height: 3, counted: true },
  // 문의 #75 (12-15): 가방 바닥 — 한 자리에 앞걸어뜨기 2코 (앞걸어뜨기 위에는 늘 앞걸어뜨기)
  fpdc_inc: { name: '앞걸어뜨기 2코 늘려뜨기',  short: '앞걸어늘', label: 'Ŧ앞∨', consume: 1, produce: 2, height: 3, counted: true },
  // X자뜨기처럼 2자리를 교차해 뜨되, 두 코 모두 기둥을 감아 뜬다 (1코 건너 걸어뜨기 → 건너뛴 코에 걸어뜨기)
  fpdc_x:   { name: '앞걸어 X자뜨기',           short: '앞걸어X', label: 'Ŧ앞✕', consume: 2, produce: 2, height: 3, counted: true },
  bpdc_x:   { name: '뒤걸어 X자뜨기',           short: '뒤걸어X', label: 'Ŧ뒤✕', consume: 2, produce: 2, height: 3, counted: true },
  bpdc_inc: { name: '뒤걸어뜨기 2코 늘려뜨기',  short: '뒤걸어늘', label: 'Ŧ뒤∨', consume: 1, produce: 2, height: 3, counted: true },
  // 구슬뜨기 · 팝콘뜨기: 한 자리에 여러 코를 떠서 1코로 모은다
  hdc_bob3: { name: '긴뜨기 3코 구슬뜨기',      short: '긴구슬3', label: '◯T3', consume: 1, produce: 1, height: 2, counted: true },
  hdc_bob4: { name: '긴뜨기 4코 구슬뜨기',      short: '긴구슬4', label: '◯T4', consume: 1, produce: 1, height: 2, counted: true },
  dc_bob3:  { name: '한길긴뜨기 3코 구슬뜨기',  short: '한길구슬3', label: '◯Ŧ3', consume: 1, produce: 1, height: 3, counted: true },
  dc_bob4:  { name: '한길긴뜨기 4코 구슬뜨기',  short: '한길구슬4', label: '◯Ŧ4', consume: 1, produce: 1, height: 3, counted: true },
  dc_bob5:  { name: '한길긴뜨기 5코 구슬뜨기',  short: '한길구슬5', label: '◯Ŧ5', consume: 1, produce: 1, height: 3, counted: true },
  hdc_pop4: { name: '긴뜨기 4코 팝콘뜨기',      short: '긴팝콘4', label: '⬭T4', consume: 1, produce: 1, height: 2, counted: true },
  hdc_pop5: { name: '긴뜨기 5코 팝콘뜨기',      short: '긴팝콘5', label: '⬭T5', consume: 1, produce: 1, height: 2, counted: true },
  dc_pop4:  { name: '한길긴뜨기 4코 팝콘뜨기',  short: '한길팝콘4', label: '⬭Ŧ4', consume: 1, produce: 1, height: 3, counted: true },
  dc_pop5:  { name: '한길긴뜨기 5코 팝콘뜨기',  short: '한길팝콘5', label: '⬭Ŧ5', consume: 1, produce: 1, height: 3, counted: true },
  // 무늬 · 장식 (12-14 형진님이 뜨는 법을 권장안에 맡김 — 작성법에 적고, 틀리면 사용자 문의로 고친다)
  //  건너뛰기   : 이전 단 1자리를 비워 둔다 (코는 안 생김)
  //  피코뜨기   : 사슬 3코 → 첫 사슬에 빼뜨기로 고리. 이전 단 자리를 안 쓰고 콧수에도 안 센다
  //  피코빼뜨기 : 사슬 3코 → 바로 앞 코 머리에 빼뜨기. 콧수는 피코와 같다
  //  X자뜨기    : 1코 건너 한길긴뜨기 → 건너뛴 코에 한길긴뜨기 (앞 코를 감싸 교차). 2자리 → 2코
  //  조개뜨기   : 한 자리에 한길긴뜨기 5코 (부채꼴). 1자리 → 5코
  //  솔잎뜨기   : 한 자리에 한길긴뜨기 7코 (큰 부채꼴). 1자리 → 7코
  sk:       { name: '건너뛰기',   short: '건너뛰기', label: '·',  consume: 1, produce: 0, height: 0, counted: false },
  picot:    { name: '피코뜨기',   short: '피코',     label: 'ꝏ',  consume: 0, produce: 0, height: 0, counted: false },
  picot_sl: { name: '피코빼뜨기', short: '피코빼',   label: 'ꝏ●', consume: 0, produce: 0, height: 0, counted: false },
  xdc:      { name: 'X자뜨기',    short: 'X자',      label: 'Ŧ✕', consume: 2, produce: 2, height: 3, counted: true },
  shell5:   { name: '조개뜨기',   short: '조개',     label: 'Ŧ⁵', consume: 1, produce: 5, height: 3, counted: true },
  // 문의 #37 답글(12-15): 한 코에 한길긴뜨기 2 · 사슬 1 · 한길긴뜨기 2 — 한길긴뜨기 4코 + 가운데 사슬 공간 1
  shell_ch: { name: '사슬 조개뜨기', short: '사슬조개', label: 'Ŧ²○Ŧ²', consume: 1, produce: 4, height: 3, counted: true, spaces: 1 },
  // V뜨기: 한 코에 한길긴뜨기 1 · 사슬 1 · 한길긴뜨기 1 — 한길긴뜨기 2코 + 가운데 사슬 공간 1 (12-17)
  dc_v:     { name: 'V뜨기',      short: 'V',        label: 'Ŧ○Ŧ', consume: 1, produce: 2, height: 3, counted: true, spaces: 1 },
  pine7:    { name: '솔잎뜨기',   short: '솔잎',     label: 'Ŧ⁷', consume: 1, produce: 7, height: 3, counted: true },
};

/** 팔레트 · 작성법 표의 기호 분류 */
export interface StitchGroup {
  id: string;
  title: string;
  syms: StitchId[];
}

// 순서 = 기호 목록 순서 (내 기호 만들기 목업 16: 기본 → 늘리기 · 줄이기 → 걸어뜨기 → 교차뜨기 → 구슬 · 팝콘 → 무늬 · 장식)
export const STITCH_GROUPS: StitchGroup[] = [
  { id: 'basic', title: '기본', syms: ['sc', 'sc_blo', 'sc_flo', 'sc_twist', 'sc_loop', 'hdc', 'dc', 'dc_blo', 'tr', 'dtr', 'ch', 'sl', 'rsc', 'sk'] },
  { id: 'incdec', title: '늘리기 · 줄이기', syms: ['inc', 'inc3', 'dec', 'sc3tog', 'hdc_inc', 'hdc_inc3', 'hdc_dec', 'hdc3tog', 'dc_inc', 'dc_inc3', 'dc_dec', 'dc3tog', 'dc4tog', 'tr_inc', 'tr_inc3', 'tr2tog', 'tr3tog', 'tr_ry'] },
  { id: 'post', title: '걸어뜨기', syms: ['fpsc', 'bpsc', 'fphdc', 'bphdc', 'fpdc', 'bpdc', 'fptr', 'bptr', 'fpdc_inc', 'bpdc_inc', 'fpdc_x', 'bpdc_x', 'fptr2tog'] },
  { id: 'cross', title: '교차뜨기', syms: ['xdc', 'hdc_x'] },
  { id: 'cluster', title: '구슬 · 팝콘', syms: ['hdc_bob2', 'hdc_bob3', 'hdc_bob4', 'dc_bob3', 'dc_bob4', 'dc_bob5', 'hdc_pop4', 'hdc_pop5', 'dc_pop4', 'dc_pop5'] },
  { id: 'pattern', title: '무늬 · 장식', syms: ['dc_v', 'shell5', 'shell_ch', 'pine7', 'picot', 'picot_sl', 'sknot', 'bouillon'] },
];

/** 전체 앱 기호 (분류 순서) */
export const ALL_SYMS: BuiltinId[] = STITCH_GROUPS.flatMap((g) => g.syms as BuiltinId[]);

const groupSyms = (id: string) => STITCH_GROUPS.find((g) => g.id === id)?.syms ?? [];

/**
 * 도안 기호를 클릭할 때 바뀌는 순서 — 같은 순환 안에서만 돈다.
 * 기본 · 늘리기 · 줄이기는 예전 순서를 그대로 두고(짧은 → 늘리기 → 줄이기 …) 새 기호를 끝에 붙인다.
 */
const CYCLES: StitchId[][] = [
  ['sc', 'inc', 'dec', 'hdc', 'hdc_inc', 'dc', 'dc_inc', 'inc3', 'hdc_dec', 'dc_dec', 'tr', 'ch', 'sl', 'dc_inc3', 'dc3tog', 'rsc', 'sk', 'sc3tog'],
  groupSyms('cluster'),
  groupSyms('post'),
  [...groupSyms('pattern'), ...groupSyms('cross')],
];

export function nextStitch(sym: StitchId): StitchId {
  const cycle = CYCLES.find((c) => c.includes(sym)) ?? CYCLES[0];
  return cycle[(cycle.indexOf(sym) + 1) % cycle.length];
}

/** 팔레트 · 표에서 기호 세로 길이 (기둥 높이에 맞춰) */
export function glyphHeight(sym: StitchId, small = false): number {
  const h = [18, 16, 18, 20, 22, 24][STITCHES[sym].height] ?? 18;
  return small ? h - 2 : h;
}

// 서술형 텍스트 → 기호 키. 긴 이름부터 매칭해야 '짧은뜨기 늘리기'가 '짧은뜨기'로 잘못 잡히지 않는다.
// 공백을 제거한 문자열 기준으로 비교한다.
const BUILTIN_ALIASES: [string, StitchId][] = [
  // «1길 · 2길» 표기 (일본식 책) — 12-14
  ['2길긴뜨기', 'tr'], ['1길긴뜨기', 'dc'],
  // 12-21 추가 기호
  ['세길긴뜨기', 'dtr'], ['3길긴뜨기', 'dtr'],
  ['짧은뜨기앞걸어뜨기', 'fpsc'], ['앞걸어짧은뜨기', 'fpsc'], ['짧은앞걸어뜨기', 'fpsc'],
  ['짧은뜨기뒤걸어뜨기', 'bpsc'], ['뒤걸어짧은뜨기', 'bpsc'], ['짧은뒤걸어뜨기', 'bpsc'],
  ['두길긴뜨기앞걸어뜨기', 'fptr'], ['앞걸어두길긴뜨기', 'fptr'], ['2길긴뜨기앞걸어뜨기', 'fptr'],
  ['두길긴뜨기뒤걸어뜨기', 'bptr'], ['뒤걸어두길긴뜨기', 'bptr'], ['2길긴뜨기뒤걸어뜨기', 'bptr'],
  ['1길긴뜨기1코늘려뜨기', 'dc_inc'], ['1길긴뜨기늘려뜨기', 'dc_inc'], ['한길긴뜨기1코늘려뜨기', 'dc_inc'],
  ['1길긴뜨기2코모아뜨기', 'dc_dec'], ['1길긴뜨기모아뜨기', 'dc_dec'],
  // «N코 늘려뜨기 · N코 넣어뜨기» = 한 자리에 N코 (1→N) — #37 (12-15) 문의 표기에 맞춤
  ['짧은뜨기1코늘려뜨기', 'inc'], ['짧은뜨기2코늘려뜨기', 'inc'], ['짧은뜨기2코넣어뜨기', 'inc'],
  ['짧은뜨기3코늘려뜨기', 'inc3'], ['짧은뜨기3코넣어뜨기', 'inc3'], ['3코늘려뜨기', 'inc3'], ['3코넣어뜨기', 'inc3'],
  ['2코늘려뜨기', 'inc'], ['2코넣어뜨기', 'inc'],
  ['긴뜨기2코늘려뜨기', 'hdc_inc'], ['긴뜨기2코넣어뜨기', 'hdc_inc'],
  ['한길긴뜨기2코늘려뜨기', 'dc_inc'], ['1길긴뜨기2코늘려뜨기', 'dc_inc'], ['한길긴뜨기2코넣어뜨기', 'dc_inc'], ['1길긴뜨기2코넣어뜨기', 'dc_inc'],
  ['한길긴뜨기3코늘려뜨기', 'dc_inc3'], ['1길긴뜨기3코늘려뜨기', 'dc_inc3'], ['한길긴뜨기3코넣어뜨기', 'dc_inc3'], ['1길긴뜨기3코넣어뜨기', 'dc_inc3'],
  ['짧은뜨기3코모아뜨기', 'sc3tog'], ['3코모아뜨기', 'sc3tog'], ['짧은뜨기3코줄이기', 'sc3tog'],
  ['긴뜨기4코구슬뜨기', 'hdc_bob4'],
  ['한길긴뜨기4코구슬뜨기', 'dc_bob4'], ['1길긴뜨기4코구슬뜨기', 'dc_bob4'],
  ['한길긴뜨기4코팝콘뜨기', 'dc_pop4'], ['1길긴뜨기4코팝콘뜨기', 'dc_pop4'],
  ['한길긴뜨기3코모아뜨기', 'dc3tog'], ['1길긴뜨기3코모아뜨기', 'dc3tog'],
  ['되돌아짧은뜨기', 'rsc'], ['되돌아뜨기', 'rsc'],
  ['한길긴뜨기앞걸어뜨기', 'fpdc'], ['1길긴뜨기앞걸어뜨기', 'fpdc'], ['앞걸어뜨기', 'fpdc'],
  ['한길긴뜨기뒤걸어뜨기', 'bpdc'], ['1길긴뜨기뒤걸어뜨기', 'bpdc'], ['뒤걸어뜨기', 'bpdc'],
  // 한 자리에 걸어뜨기 2코 (문의 #75)
  ['앞걸어뜨기2코늘려뜨기', 'fpdc_inc'], ['앞걸어뜨기2코넣어뜨기', 'fpdc_inc'], ['앞걸어뜨기늘리기', 'fpdc_inc'], ['앞걸어뜨기늘려뜨기', 'fpdc_inc'],
  ['한길긴뜨기앞걸어뜨기2코늘려뜨기', 'fpdc_inc'], ['1길긴뜨기앞걸어뜨기2코늘려뜨기', 'fpdc_inc'], ['한길긴뜨기앞걸어뜨기늘리기', 'fpdc_inc'],
  ['뒤걸어뜨기2코늘려뜨기', 'bpdc_inc'], ['뒤걸어뜨기2코넣어뜨기', 'bpdc_inc'], ['뒤걸어뜨기늘리기', 'bpdc_inc'], ['뒤걸어뜨기늘려뜨기', 'bpdc_inc'],
  ['한길긴뜨기뒤걸어뜨기2코늘려뜨기', 'bpdc_inc'], ['1길긴뜨기뒤걸어뜨기2코늘려뜨기', 'bpdc_inc'], ['한길긴뜨기뒤걸어뜨기늘리기', 'bpdc_inc'],
  // 앞 · 뒤 없는 «걸어뜨기» · «앞코 걸어뜨기» 는 읽지 않는다 — 앞걸어뜨기가 아니라 앞코를 바늘에 걸고 다음 코로 넘어가는
  // 다른 동작이라 기호가 없다. 서술형 메모(#)로 적는다 (문의 #70, 12-15 형진님)
  ['긴뜨기3코구슬뜨기', 'hdc_bob3'],
  ['한길긴뜨기3코구슬뜨기', 'dc_bob3'], ['1길긴뜨기3코구슬뜨기', 'dc_bob3'],
  ['한길긴뜨기5코구슬뜨기', 'dc_bob5'], ['1길긴뜨기5코구슬뜨기', 'dc_bob5'],
  ['건너뛰기', 'sk'], ['건너뛰고', 'sk'], ['건너뛰어', 'sk'], ['skip', 'sk'],
  ['피코뜨기', 'picot'], ['피코', 'picot'], ['picot', 'picot'],
  ['피코빼뜨기', 'picot_sl'], ['빼뜨기피코', 'picot_sl'],
  ['앞걸어x자뜨기', 'fpdc_x'], ['앞걸어뜨기x자뜨기', 'fpdc_x'], ['x자앞걸어뜨기', 'fpdc_x'], ['앞걸어교차뜨기', 'fpdc_x'], ['교차앞걸어뜨기', 'fpdc_x'],
  ['뒤걸어x자뜨기', 'bpdc_x'], ['뒤걸어뜨기x자뜨기', 'bpdc_x'], ['x자뒤걸어뜨기', 'bpdc_x'], ['뒤걸어교차뜨기', 'bpdc_x'], ['교차뒤걸어뜨기', 'bpdc_x'],
  ['x자뜨기', 'xdc'], ['x자교차뜨기', 'xdc'], ['교차뜨기', 'xdc'], ['한길긴뜨기교차뜨기', 'xdc'],
  // 표기는 하나만 (12-17 «도안 표기는 정해진 하나만»)
  ['v뜨기', 'dc_v'],
  ['사슬조개뜨기', 'shell_ch'], ['가운데사슬조개뜨기', 'shell_ch'], ['조개뜨기2-1-2', 'shell_ch'], ['2-1-2조개뜨기', 'shell_ch'],
  ['2코사슬1조개뜨기', 'shell_ch'], ['한길긴뜨기2코사슬1조개뜨기', 'shell_ch'], ['1길긴뜨기2코사슬1조개뜨기', 'shell_ch'],
  // 12-21 형진님 기호표
  ['바늘돌려짧은뜨기', 'sc_twist'], ['돌려짧은뜨기', 'sc_twist'],
  ['짧은링뜨기', 'sc_loop'], ['짧은뜨기링뜨기', 'sc_loop'], ['링뜨기', 'sc_loop'],
  ['긴뜨기3코늘려뜨기', 'hdc_inc3'], ['긴뜨기3코넣어뜨기', 'hdc_inc3'],
  ['긴뜨기3코모아뜨기', 'hdc3tog'],
  ['긴뜨기교차뜨기', 'hdc_x'], ['긴뜨기x자뜨기', 'hdc_x'],
  ['긴뜨기앞걸어뜨기', 'fphdc'], ['앞걸어긴뜨기', 'fphdc'],
  ['긴뜨기뒤걸어뜨기', 'bphdc'], ['뒤걸어긴뜨기', 'bphdc'],
  ['긴뜨기2코구슬뜨기', 'hdc_bob2'],
  ['칠보뜨기', 'sknot'],
  ['역y뜨기', 'tr_ry'],
  ['두길긴뜨기앞걸어2코모아뜨기', 'fptr2tog'], ['2길긴뜨기앞걸어2코모아뜨기', 'fptr2tog'],
  ['두길긴뜨기2코모아뜨기', 'tr2tog'], ['2길긴뜨기2코모아뜨기', 'tr2tog'], ['두길긴뜨기줄이기', 'tr2tog'], ['두길2코모아뜨기', 'tr2tog'], ['두길긴2코모아뜨기', 'tr2tog'],
  ['두길긴뜨기3코모아뜨기', 'tr3tog'], ['2길긴뜨기3코모아뜨기', 'tr3tog'], ['두길3코모아뜨기', 'tr3tog'], ['두길긴3코모아뜨기', 'tr3tog'],
  ['두길긴뜨기2코늘려뜨기', 'tr_inc'], ['2길긴뜨기2코늘려뜨기', 'tr_inc'], ['두길긴뜨기늘리기', 'tr_inc'], ['두길2코늘리기', 'tr_inc'], ['2길2코늘리기', 'tr_inc'], ['두길긴2코늘려뜨기', 'tr_inc'],
  ['두길긴뜨기3코늘려뜨기', 'tr_inc3'], ['2길긴뜨기3코늘려뜨기', 'tr_inc3'], ['두길3코늘리기', 'tr_inc3'], ['두길긴3코늘려뜨기', 'tr_inc3'],
  ['한길긴뜨기4코모아뜨기', 'dc4tog'], ['1길긴뜨기4코모아뜨기', 'dc4tog'], ['한길4코모아뜨기', 'dc4tog'],
  ['한길긴뜨기이랑뜨기', 'dc_blo'], ['한길이랑뜨기', 'dc_blo'], ['1길긴뜨기이랑뜨기', 'dc_blo'], ['한길긴뜨기뒷이랑', 'dc_blo'],
  ['감아뜨기', 'bouillon'], ['한길긴감아뜨기', 'bouillon'],
  ['조개뜨기', 'shell5'], ['한길긴뜨기5코조개뜨기', 'shell5'], ['1길긴뜨기5코조개뜨기', 'shell5'],
  ['솔잎뜨기', 'pine7'], ['한길긴뜨기7코솔잎뜨기', 'pine7'], ['1길긴뜨기7코솔잎뜨기', 'pine7'],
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
BUILTIN_ALIASES.sort((a, b) => b[0].length - a[0].length);
/** 앱 이름 + 내 기호 이름 (내 기호를 등록할 때마다 다시 만든다) */
let ALIASES: [string, StitchId][] = BUILTIN_ALIASES;
/** 내 기호를 등록할 때마다 1씩 — 파서의 정규식 · 화면 계산이 다시 만들어지게 */
let customVersion = 0;

export function symbolsVersion(): number {
  return customVersion;
}

/** 앱에 들어 있는 기호인지 */
export function isBuiltin(sym: string): sym is BuiltinId {
  return !sym.startsWith('u_') && sym in STITCHES;
}

/** 이 낱말이 앱 기호 이름으로 이미 쓰이는지 (공백 · 대소문자 무시) */
export function builtinAliasOf(word: string): StitchId | null {
  const w = word.replace(/\s+/g, '').toLowerCase();
  for (const [a, sym] of BUILTIN_ALIASES) if (a === w) return sym;
  return null;
}

/**
 * 내 기호를 기호 표 · 서술형 이름에 등록한다 (전에 등록한 내 기호는 모두 바뀐다).
 * 앞에 있는 것이 이름을 먼저 차지한다. 앱 기호 이름과 겹치는 이름은 읽지 않는다.
 */
export function registerCustomEntries(entries: { id: CustomId; info: StitchInfo; names: string[] }[]): void {
  for (const k of Object.keys(STITCHES)) if (k.startsWith('u_')) delete STITCHES[k as CustomId];
  const extra: [string, StitchId][] = [];
  const taken = new Set(BUILTIN_ALIASES.map(([a]) => a));
  for (const e of entries) {
    STITCHES[e.id] = e.info;
    for (const n of e.names) {
      const w = n.replace(/\s+/g, '').toLowerCase();
      if (!w || taken.has(w)) continue;
      taken.add(w);
      extra.push([w, e.id]);
    }
  }
  ALIASES = [...BUILTIN_ALIASES, ...extra].sort((a, b) => b[0].length - a[0].length);
  customVersion++;
}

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

/** 이전 단에서 쓰는 자리 수 — 기둥과 같은 자리에 뜨는 코(same)는 0 */
export function consumeOf(t: StitchToken): number {
  return t.same || t.space ? 0 : STITCHES[t.sym].consume;
}

/**
 * 늘리기 단의 «기둥포함»: 첫 늘리기를 «기둥 + 같은 자리에 남은 코» 로 나눈다 (문의 #75).
 * 늘리기 → 같은 자리에 더 뜨는 코 · 그 반대(글로 되돌릴 때)
 */
export const SAME_SPOT_REST: Partial<Record<StitchId, StitchId>> = {
  inc: 'sc', hdc_inc: 'hdc', dc_inc: 'dc', fpdc_inc: 'fpdc', bpdc_inc: 'bpdc', inc3: 'inc', dc_inc3: 'dc_inc',
};
export const SAME_SPOT_WHOLE: Partial<Record<StitchId, StitchId>> = Object.fromEntries(
  Object.entries(SAME_SPOT_REST).map(([k, v]) => [v, k]),
);

/** 기둥 사슬 높이에 맞는 기본 코 (기둥포함 단의 첫 코) */
export function plainOfHeight(height: number): StitchId {
  return (['sc', 'sc', 'hdc', 'dc', 'tr'] as const)[height] ?? 'tr';
}

// 단 시작 기둥 사슬 수: 단의 주된(첫 번째로 뜨는 본) 코 높이를 따른다.
// 단이 기둥이 들어 있는 내 기호로 시작하면 그 기호가 기둥을 맡아 따로 붙이지 않는다 (문의 #261).
export function turningChainsFor(tokens: StitchToken[]): number {
  const first = tokens.find((t) => STITCHES[t.sym].counted);
  if (first && STITCHES[first.sym].standing) return 0;
  return first ? STITCHES[first.sym].height : 1;
}
