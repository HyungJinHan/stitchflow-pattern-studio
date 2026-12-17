import type { FlatDir, JoinMode, LoopMod, Shape, StitchId } from '../types';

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
  /** 나선뜨기: 단이 바뀌는 자리 눈금 (12시) */
  tick?: { x1: number; y1: number; x2: number; y2: number };
  inserts: InsertSlot[];
  label: { x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' };
  guide: string;
}

export interface ChartLayout {
  viewBox: [number, number, number, number];
  magicRing: { x: number; y: number; r: number } | null;
  /** 다리 잇기: 두 다리 마지막 단 (점선 원) */
  legs?: { x: number; y: number; r: number; label: string }[];
  foundation: PlacedChain[];
  rounds: RoundLayout[];
  /** 이음선 꺾은선 (SVG polyline points) — 단마다 기둥 사슬 자리를 잇는다 */
  seam: { points: string } | null;
  newRound: { path: string; x: number; y: number };
}

export interface LayoutOptions {
  shape: Shape;
  join: JoinMode;
  /** 평면 뜨는 방향 (없으면 왕복) */
  flatDir?: FlatDir;
}

export interface Span {
  a: number;
  b: number;
}
