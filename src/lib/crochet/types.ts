export type StitchId =
  | 'ch' | 'sl' | 'sc' | 'hdc' | 'dc' | 'tr'
  | 'inc' | 'inc3' | 'dec'
  | 'hdc_inc' | 'hdc_dec' | 'dc_inc' | 'dc_dec';

/** 이랑뜨기: 뒷이랑(back) / 앞이랑(front) */
export type LoopMod = 'back' | 'front';

export interface StitchToken {
  sym: StitchId;
  loop?: LoopMod;
}

export interface Round {
  /** 도안상의 단 번호 (1부터) */
  number: number;
  tokens: StitchToken[];
  /** 텍스트에 적힌 기대 콧수, 예: "(18코)" */
  expected: number | null;
  /** 원문 줄 번호 (1부터) */
  line: number;
  /** 단 시작 기둥 사슬 수 */
  turningChains: number;
  /** 단 맨 바깥의 가장 긴 반복 «( … ) x N» — tokens 안 시작 위치 · 한 묶음 길이 · 횟수 (사각 모서리 배치에 쓴다) */
  repeat?: RepeatInfo;
}

export interface RepeatInfo {
  start: number;
  len: number;
  times: number;
}

export type StartType = 'magic' | 'chain' | 'none';

export interface PatternStart {
  type: StartType;
  /** 기초 사슬 수 (type === 'chain' 일 때) */
  chains: number;
}

export interface ParseWarning {
  line: number;
  msg: string;
}

export interface ParsedPattern {
  start: PatternStart;
  rounds: Round[];
  warnings: ParseWarning[];
}

/** 도안 모양: 원형 / 타원형 / 사각 / 평면(왕복뜨기) */
export type Shape = 'circle' | 'oval' | 'square' | 'flat';

/** 단 마무리 방식: 빼뜨기로 닫고 기둥 사슬로 올라감 / 나선형(연속) */
export type JoinMode = 'joined' | 'spiral';

export interface Part {
  id: string;
  name: string;
  qty: number;
  shape: Shape;
  join: JoinMode;
  text: string;
  /** 'r-s' (단 인덱스-코 인덱스) → 실 색상 */
  colors: Record<string, string>;
}

export interface ProjectData {
  parts: Part[];
  activePartId: string;
}

export interface Project {
  id: string;
  title: string;
  data: ProjectData;
  photoUrl: string | null;
  /** 목록 카드용 작은 사진 (없으면 photoUrl 과 같다) */
  thumbUrl?: string | null;
  updatedAt: string;
}
