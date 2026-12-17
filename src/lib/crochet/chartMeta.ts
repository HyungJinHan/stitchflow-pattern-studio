import { SHAPE_LABEL } from './presets';
import type { Part, ParsedPattern } from './types';
import type { PatternReport } from './validate';

type PartShape = Pick<Part, 'shape' | 'join' | 'flatDir'>;

/** 평면 뜨는 방향 이름 (없으면 왕복) */
export function flatDirLabel(part: Pick<Part, 'flatDir'>): string {
  return part.flatDir === 'oneway' ? '편도뜨기' : part.flatDir === 'round' ? '둘레뜨기' : '왕복뜨기';
}

/** 단 마무리 이름: 평면은 뜨는 방향, 그 밖은 나선뜨기 / 빼뜨기로 닫기 */
export function finishLabel(part: PartShape): string {
  if (part.shape === 'flat') return flatDirLabel(part);
  return part.join === 'spiral' ? '나선뜨기' : '빼뜨기로 닫기';
}

/** 마지막 단 콧수 (단이 없으면 0) */
export function lastStitches(report: PatternReport): number {
  return report.rounds.at(-1)?.stitches ?? 0;
}

/** 저장 · 출력 제목 아래 한 줄: 모양 · 마무리 · 단 수 · 마지막 단 콧수 */
export function chartInfo(part: PartShape, report: PatternReport): string {
  return [
    SHAPE_LABEL[part.shape],
    finishLabel(part),
    `${report.rounds.length}단`,
    `마지막 단 ${lastStitches(report)}코`,
  ].join(' · ');
}

/** 저장 · 출력 아래쪽 범례 한 줄 */
export function chartLegend(part: PartShape, showSlip: boolean): string {
  if (part.shape === 'flat') {
    if (part.flatDir === 'round') return '○ 기둥 사슬 · 빨간 눈금: 단이 바뀌는 자리 · 빙 둘러 뜬 단을 펼친 그림 (모든 단 ←, 왼쪽 끝은 오른쪽 끝으로 이어짐)';
    return part.flatDir === 'oneway'
      ? '○ 기둥 사슬 · 화살표: 뜨는 방향 (모든 단 ←, 단마다 오른쪽에서 새로 시작)'
      : '○ 기둥 사슬 · 화살표: 뜨는 방향 (홀수 단 ←, 짝수 단 →)';
  }
  if (part.join === 'spiral') {
    if (part.shape === 'square') return '▼ 단 시작 표시 · 나선뜨기 (기둥 사슬 · 빼뜨기 없음)';
    return `▼ 시작 · 빨간 눈금: 단이 바뀌는 자리 · 나선뜨기 (기둥 사슬 · 빼뜨기 없이 이어 뜸${showSlip ? ', 끝에 빼뜨기 ● 1코' : ''})`;
  }
  return showSlip ? '● 12시 이음선: 기둥 사슬(○) + 빼뜨기(●)' : '○ 12시 이음선: 기둥 사슬 (빼뜨기로 닫음)';
}

/** 편집기 위 «시작» 표시 */
export function startLabel(parsed: ParsedPattern, part: PartShape): string {
  if (parsed.start.type === 'magic') return parsed.start.ring === 'joined' ? '원형뜨기 시작 (빼뜨기 마무리)' : '매직링 시작';
  if (parsed.start.type === 'chain') {
    const from = parsed.start.from && parsed.start.from > 1 ? ` · 오른쪽에서 ${parsed.start.from}코째 시작` : '';
    return `${parsed.start.closed ? '사슬 고리' : '기초 사슬'} ${parsed.start.chains}코${from}`;
  }
  if (parsed.start.type === 'join') return '다리 잇기';
  return SHAPE_LABEL[part.shape];
}
