import type { Showcase } from '@/lib/showcase';
/** 앱에 들어 있는 기호 */
export type BuiltinId =
  | 'ch' | 'sl' | 'sc' | 'hdc' | 'dc' | 'tr'
  | 'inc' | 'inc3' | 'dec' | 'sc3tog'
  | 'hdc_inc' | 'hdc_dec' | 'dc_inc' | 'dc_dec'
  | 'dc_inc3' | 'dc3tog' | 'rsc' | 'fpdc' | 'bpdc' | 'fpdc_inc' | 'bpdc_inc' | 'fpdc_x' | 'bpdc_x'
  | 'hdc_bob3' | 'hdc_bob4' | 'dc_bob3' | 'dc_bob4' | 'dc_bob5' | 'hdc_pop4' | 'hdc_pop5' | 'dc_pop4' | 'dc_pop5'
  | 'sk' | 'picot' | 'picot_sl' | 'xdc' | 'shell5' | 'shell_ch' | 'pine7' | 'dc_v'
  | 'sc_blo' | 'sc_flo' | 'dtr' | 'fpsc' | 'bpsc' | 'fptr' | 'bptr'
  | 'sc_twist' | 'sc_loop' | 'hdc_inc3' | 'hdc3tog' | 'hdc_x' | 'fphdc' | 'bphdc' | 'hdc_bob2' | 'sknot' | 'tr_ry' | 'fptr2tog'
  | 'tr2tog' | 'tr3tog' | 'tr_inc' | 'tr_inc3' | 'dc4tog' | 'dc_blo' | 'bouillon';

/** 형진님이 직접 만든 기호 (내 기호) — «u_» 로 시작 */
export type CustomId = `u_${string}`;

export type StitchId = BuiltinId | CustomId;

/** 이랑뜨기: 뒷이랑(back) / 앞이랑(front) */
export type LoopMod = 'back' | 'front';

export interface StitchToken {
  sym: StitchId;
  loop?: LoopMod;
  /** «기둥포함» 단의 첫 코 — 기둥 사슬이 이 코 1개 몫을 한다 (사슬로 그리고 콧수에 넣는다, 문의 #75) */
  standing?: boolean;
  /**
   * 바로 앞 기둥과 같은 자리에 뜨는 코 — 이전 단 자리를 따로 쓰지 않는다 (consume 0).
   * 늘리기 단의 «기둥포함»: 첫 늘리기 = 기둥 + 같은 자리 1코 (문의 #75, 12-15 답)
   */
  same?: boolean;
  /** 앞 단 사슬 아래 빈 곳(사슬 구멍)에 떠 넣는 첫 코 — 앞 단 코를 쓰지 않는다 (consume 0). 같은 구멍의 나머지 코는 same */
  space?: boolean;
}

export interface Round {
  /** 도안상의 단 번호 (1부터) */
  number: number;
  tokens: StitchToken[];
  /** 텍스트에 적힌 기대 콧수, 예: "(18코)" */
  expected: number | null;
  /** 원문 줄 번호 (1부터) */
  line: number;
  /** 세트 반복 «4~30단: 1~3단 반복» 이 만든 단 — 적힌 범위와, 이 단이 그대로 본뜬 단(rounds 순서) */
  set?: RoundSet;
  /** 단 시작 기둥 사슬 수 (기둥포함 단은 0 — 첫 코 자리에 기둥을 그린다) */
  turningChains: number;
  /**
   * 둘레뜨기(펼친 그림)에서 이 단만 시작 자리를 따로 정했을 때 — 오른쪽에서 몇 코째 (1부터, 기초 사슬 자리로 센다).
   * «2단 (5코째부터): …» 처럼 적는다. 없으면 시작 줄의 기본값(start.from)을 따른다.
   */
  from?: number;
  /**
   * 단 앞에서 빼뜨기로 자리를 옮긴 코 수 «3단: 빼뜨기 2코로 이동, …» — 이전 단 코 N개에 빼뜨기를 하고 그 자리에서 단을 시작한다.
   * 콧수에는 들지 않는다. 다음 단도 옮긴 자리에서 이어서 시작한다.
   */
  moveBy?: number;
  /**
   * 단 끝에서 이전 단 코를 남기고 돌아선 코 수 «2단: 짧은뜨기 6코, 4코 남기고 돌아서기 (6코)» (경사뜨기 · 되돌아뜨기).
   * 남긴 코는 이전 단 코를 쓴 것으로 세고, 그 단 콧수에는 들지 않는다. 같은 쪽으로 가는 뒤 단이 이어서 떠 넣을 수 있다.
   */
  leave?: number;
  /** 단 맨 바깥의 가장 긴 반복 «( … ) x N» — tokens 안 시작 위치 · 한 묶음 길이 · 횟수 (사각 모서리 배치에 쓴다) */
  repeat?: RepeatInfo;
}

export interface RepeatInfo {
  start: number;
  len: number;
  times: number;
}

export type StartType = 'magic' | 'chain' | 'none' | 'join';

export interface PatternStart {
  type: StartType;
  /** 기초 사슬 수 (type === 'chain' 일 때) · 두 다리 사이 사슬 수 (type === 'join' 일 때) */
  chains: number;
  /** 다리 잇기 (type === 'join' 일 때) */
  join?: JoinStart;
  /**
   * 원형 시작이 정하는 이음 방식 (type === 'magic' 일 때, 문의 #39)
   *  «매직링» = 나선뜨기 · «원형뜨기» = 빼뜨기 마무리 · «매직링 (빼뜨기 마무리)» 처럼 덧붙이면 그쪽
   */
  ring?: JoinMode;
  /** «사슬 12코 원형코»: 기초 사슬을 고리로 이어 빙 둘러 뜬다 (type === 'chain' 일 때) */
  closed?: boolean;
  /** 둘레뜨기(펼친 그림)의 기본 단 시작 자리 — 오른쪽에서 몇 코째 (1부터). «시작: …, 오른쪽에서 9코째부터» */
  from?: number;
}

/**
 * 다리 잇기: 두 다리의 마지막 단과 사이 사슬 양쪽을 한 바퀴로 이어 몸통 1단을 뜬다.
 *  «시작: 다리 잇기 (다리, 사슬 3)» — 같은 작품의 «다리» 파트(수량 2) 두 개
 *  «시작: 다리 잇기 (왼다리 + 오른다리, 사슬 3)» — 서로 다른 두 파트
 */
export interface JoinStart {
  /** 적힌 파트 이름 (1개면 같은 파트 두 개) */
  names: string[];
  /** 두 다리 마지막 단 콧수 (파트를 못 찾으면 null) */
  /** «다리» 없이 적은 잇기 «시작: 잇기 (원)» — 그 파츠가 없어도 주의를 띄우지 않는다 */
  loose?: boolean;
  legs: [number, number] | null;
}

/** 다리 잇기에서 다른 파트 정보를 찾을 때 쓰는 문맥 */
export interface ParseContext {
  /** 이름이 같은 파트의 마지막 단 콧수와 수량 (없으면 null) */
  partInfo(name: string): { last: number; qty: number } | null;
}

/** 다리 잇기 한 바퀴의 콧수 = 두 다리 둘레 + 사이 사슬 양쪽 */
export function joinRingCount(start: PatternStart): number | null {
  if (start.type !== 'join' || !start.join?.legs) return null;
  return start.join.legs[0] + start.join.legs[1] + start.chains * 2;
}

export interface ParseWarning {
  line: number;
  msg: string;
}

export interface ParsedPattern {
  start: PatternStart;
  rounds: Round[];
  warnings: ParseWarning[];
  /** 영어로 적은 줄을 읽었으면 true (상태줄에 「영어 도안으로 읽었어요」) */
  english?: boolean;
}

/** 세트 반복: first~last 단이 from~to 단을 차례로 되풀이한다. src = 본뜬 단 (세트를 다시 본뜨면 맨 처음 적은 단) */
export interface RoundSet {
  from: number;
  to: number;
  first: number;
  last: number;
  src: number;
}

/** 도안 모양: 원형 / 타원형 / 사각 / 평면 */
export type Shape = 'circle' | 'oval' | 'square' | 'flat';

/** 단 마무리 방식: 빼뜨기로 닫고 기둥 사슬로 올라감 / 나선형(연속) */
export type JoinMode = 'joined' | 'spiral';

/** 평면 뜨는 방향: 왕복(단마다 뒤집어 뜸) / 편도(모든 단을 같은 쪽에서 새로 시작해 한 방향으로) / 둘레(빙 둘러 뜬 단을 펼쳐 그림) */
export type FlatDir = 'turn' | 'oneway' | 'round';

/** 둘레뜨기 한 줄 그리기: 가운데 생략 / 모두 그리기 (보기만 바뀌고 도안 글은 그대로) */
export type AroundView = 'fold' | 'full';

/** 한 단에서 끌어 옮긴 자리. n · k 가 지금과 다르면(코 수 · 모양이 바뀌면) 원래 자리에 그린다 */
export interface RowMoves {
  /** 옮길 때의 코(기호) 수 */
  n: number;
  /** 옮길 때의 모양 (moveKind) */
  k: string;
  /** 코 순서 · 't' 기둥 · 'p' 빼뜨기 · 'n' 단 번호 → [가로, 세로, 기울기] */
  s: Record<string, [number, number, number]>;
}

/** 도식 위에 적은 글자 — 그림에만 있고 도안 글 · 콧수와 상관없다 (notes.ts) */
export interface ChartNote {
  id: string;
  /** 맞춤 기준점의 x · 첫 줄 글자 밑선의 y (도식 좌표) */
  x: number;
  y: number;
  text: string;
  size: number;
  /** #rrggbb, 없으면 기본 글자색 */
  color?: string;
  bold?: boolean;
  italic?: boolean;
  /** 없으면 가운데 */
  align?: 'left' | 'right';
}

export interface Part {
  id: string;
  name: string;
  qty: number;
  shape: Shape;
  join: JoinMode;
  /** 평면일 때만 — 없으면 왕복 */
  flatDir?: FlatDir;
  /** 둘레뜨기: 한 줄 그리기 — 가운데 생략 / 모두 그리기 (없으면 한 바퀴 24코 넘을 때 생략) */
  aroundView?: AroundView;
  /** 둘레뜨기 가운데 생략: 기둥 양옆에 보일 코 수 (2~6, 없으면 3) */
  foldKeep?: number;
  /** 평면: 세트 반복(«4~30단: 1~3단 반복»)을 한 띠로 접어 보기 / 모두 그리기 (없으면 접기) */
  setView?: AroundView;
  text: string;
  /** 'r-s' (단 인덱스-코 인덱스) → 예전에 도식에서 칠한 실 색상. 이제 그리지 않지만 적어 둔 것은 지우지 않는다 */
  colors: Record<string, string>;
  /** 도식에서 끌어 옮긴 자리 (단 인덱스 → 그 단에서 옮긴 것) — 그림만 바뀐다 (moves.ts) */
  moves?: Record<string, RowMoves>;
  /** 도식 위에 적은 글자 */
  notes?: ChartNote[];
  /** 뜨는 중 모드: 지금 뜨는 단 (parsed.rounds 순서, 0부터). 없으면 첫 단 */
  progress?: number;
}

export interface ProjectData {
  parts: Part[];
  activePartId: string;
  /** 이 작품에 쓴 내 기호의 복사본 — 내 기호 목록에서 지워도 도식이 깨지지 않게 (저장할 때 채운다) */
  symbols?: CustomSymbol[];
  /** 작품 정보 — 실 · 바늘 · 크기 등 (모두 비워 둘 수 있다) */
  info?: WorkInfo;
}

/** 작품 정보 칸 (목업 2) — 글자 그대로 적어 두는 메모라 형식을 따지지 않는다 */
export interface WorkInfo {
  yarn?: string;
  /** 실 색 견본 (#rrggbb) */
  yarnColor?: string;
  yarnAmount?: string;
  hook?: string;
  size?: string;
  gauge?: string;
  started?: string;
  finished?: string;
  memo?: string;
}

/** 내 기호의 조각 하나 — 앱 기호를 옮기고 · 키우고 · 돌려서 붙인다 (좌표는 기호 칸 30×30 기준, 가운데 0) */
export interface CustomPart {
  sym: BuiltinId;
  /** 사슬처럼 같은 조각을 세로로 몇 개 쌓는지 (기본 1) */
  n?: number;
  x: number;
  y: number;
  /** 크기 (1 = 100%) */
  scale: number;
  /** 기울기 (도) */
  rot: number;
  /** 좌우 뒤집기 */
  flip?: boolean;
  /** 색 (#rrggbb, 없으면 기본 글자색) */
  color?: string;
}

/** 내 기호 (조합 기호) */
export interface CustomSymbol {
  id: CustomId;
  name: string;
  /** 서술형 도안 · 기호 목록에 쓰는 짧은 이름 */
  short: string;
  /** parts = 기호 붙이기, letter = 원 안 글자 */
  kind: 'parts' | 'letter';
  /** 앞에 있는 조각이 아래(먼저 그림) */
  parts: CustomPart[];
  letter?: string;
  /** 글자로 표시할 때의 색 */
  color?: string;
  /** 범례에 나오는 설명 */
  desc?: string;
  consume: number;
  produce: number;
  height: number;
  /** 기둥이 들어 있는 기호 — 이 기호로 시작하는 단은 기둥 사슬을 따로 붙이지 않는다 (문의 #261) */
  standing?: boolean;
  /** 기호 목록 분류: '' = 내 기호, 앱 분류 id (basic …), 또는 «cat:이름» = 직접 만든 분류 */
  group: string;
}

export interface Project {
  id: string;
  title: string;
  data: ProjectData;
  photoUrl: string | null;
  /** 목록 카드용 작은 사진 (없으면 photoUrl 과 같다) */
  thumbUrl?: string | null;
  /** 공방 사이트에 보이기 (켠 적 없으면 null) */
  showcase?: Showcase | null;
  updatedAt: string;
}
