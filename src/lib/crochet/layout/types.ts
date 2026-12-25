import type { AroundView, ChartNote, FlatDir, JoinMode, LoopMod, Shape, StitchId } from '../types';

// 도식 배치 결과 · 옵션 타입

export interface PlacedStitch {
  r: number;
  s: number;
  sym: StitchId;
  loop?: LoopMod;
  x: number;
  y: number;
  rot: number;
  /** 기호 세로 길이 (단 두께) */
  h: number;
  /** 늘리기/줄이기 기호가 벌어지는 폭 */
  spread: number;
  /** 기둥포함 단의 첫 코 — 기둥 사슬 수만큼 세로 사슬로 그린다 */
  standing?: number;
  /** 기둥이 든 내 기호: 그 안의 기둥 사슬을 12시 이음선에 곧게 세울 자리 · 각도 (이 코 기준 좌표) */
  post?: { x: number; y: number; rot: number };
  /** 기둥과 같은 자리에 뜬 코 (늘리기 단의 기둥포함) */
  same?: boolean;
}

export interface PlacedChain {
  x: number;
  y: number;
  rot: number;
}

export interface InsertSlot {
  r: number;
  after: number;
  x: number;
  y: number;
}

export interface RoundLayout {
  r: number;
  number: number;
  /** 평면 도식에서 범위 줄(«5~28단»)을 한 단으로 접어 그렸을 때 — 범위 마지막 단의 순번 · 단 번호 */
  last?: { r: number; number: number };
  stitches: PlacedStitch[];
  turning: PlacedChain[];
  /** 단 마무리 빼뜨기(●) — 기둥 사슬 꼭대기 바로 옆, 12시 이음선에 붙여 그린다 */
  slip: { x: number; y: number } | null;
  marker: PlacedChain | null;
  /** 단 앞 빼뜨기로 자리 옮기기 «빼뜨기 2코로 이동»: 이전 단 코 머리에 뜬 빼뜨기(●) 자리 */
  moves?: PlacedChain[];
  /** 나선뜨기: 단이 바뀌는 자리 눈금 (12시) */
  tick?: { x1: number; y1: number; x2: number; y2: number };
  inserts: InsertSlot[];
  label: { x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' };
  guide: string;
  /**
   * 둘레뜨기(펼친 그림): 끌어서 옮길 수 있는 단 시작 자리 (기둥 · 이음선).
   *  from = 지금 자리(오른쪽에서 몇 코째), own = 이 단 줄에 따로 적었는지, line = 원문 줄(1부터)
   */
  seamHandle?: {
    x: number;
    y0: number;
    y1: number;
    from: number;
    own: boolean;
    line: number;
    move?: { prevFrom: number };
    /** 이 단이 시작할 수 있는 자리 (이전 단 코 사이에 떨어지는 칸). 모든 칸이면 없다 */
    stops?: number[];
  };
}

export interface ChartLayout {
  viewBox: [number, number, number, number];
  magicRing: { x: number; y: number; r: number } | null;
  /** 다리 잇기: 두 다리 마지막 단 (점선 원) */
  legs?: { x: number; y: number; r: number; label: string }[];
  foundation: PlacedChain[];
  rounds: RoundLayout[];
  /** 평면: 접어 그린 세트 반복 («4~30단: 1~3단 반복» → 띠 하나) */
  sets?: SetBand[];
  /** 이음선 꺾은선 (SVG polyline points) — 단마다 기둥 사슬 자리를 잇는다 */
  seam: { points: string } | null;
  newRound: { path: string; x: number; y: number; /** 끌어 올린 맨 윗단에 비켜서는 만큼 (평면) */ dy?: number };
  /** 둘레뜨기(펼친 그림): 도식 x → 단 시작 자리 셈에 쓴다 (한 바퀴 너비 · 자리 칸 수 · 시작 줄의 기본 자리) */
  around?: AroundInfo;
  /** 도식 위에 적은 글자 · 글자를 빼고 잰 도식 범위 (줄 맞춤의 가운데) */
  notes?: ChartNote[];
  frame?: [number, number, number, number];
  /** 둘레뜨기 가운데 생략: 접은 자리(물결)와 그 자리를 그릴 단 띠 */
  fold?: { gaps: FoldGap[]; bands: { y0: number; y1: number }[] };
}

export interface SetBand {
  /** 접은 단의 처음 · 끝 순번 */
  r0: number;
  r1: number;
  /** 한 세트가 본뜬 단의 순번 (세트 안의 차례대로) */
  srcs: number[];
  /** 적힌 단 번호: first~last 단이 from~to 단을 되풀이 */
  from: number;
  to: number;
  first: number;
  last: number;
  y0: number;
  y1: number;
  w: number;
  labelX: number;
}

export interface AroundInfo {
  width: number;
  base: number;
  from: number;
  /** 지금 보기 (설정값, 없으면 한 바퀴 24코 넘을 때 생략) · 기둥 양옆 코 수 */
  view: AroundView;
  keep: number;
  /** 가운데 생략으로 그렸을 때만: 칸 b(오른쪽에서 b+1코째)의 오른쪽 끝 x. 접힌 칸은 NaN */
  edges?: number[];
}

export interface FoldGap {
  /** 물결 상자 왼쪽 x · 너비 · 접은 코 수 */
  x: number;
  w: number;
  count: number;
}

export interface LayoutOptions {
  shape: Shape;
  join: JoinMode;
  /** 평면 뜨는 방향 (없으면 왕복) */
  flatDir?: FlatDir;
  /** 둘레뜨기 한 줄 그리기 · 기둥 양옆 코 수 · 코 표시 (표시가 다른 코는 접지 않는다) */
  aroundView?: AroundView;
  foldKeep?: number;
  /** 평면: 세트 반복을 접어 보기 (기본) / 모두 그리기 */
  setView?: AroundView;
  colors?: Record<string, string>;
}

export interface Span {
  a: number;
  b: number;
}
