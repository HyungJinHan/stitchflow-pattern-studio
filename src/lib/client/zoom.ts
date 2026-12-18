/** 도식 배율 — 도구 줄 ± · 단축키 · Ctrl+휠이 함께 쓴다 */
export const ZOOM = { min: 0.5, max: 4, step: 0.2 } as const;

const clampZoom = (z: number) => Math.min(ZOOM.max, Math.max(ZOOM.min, z));

/** ± 한 칸 (20%) */
export function zoomStep(z: number, dir: 1 | -1): number {
  return clampZoom(+(z + dir * ZOOM.step).toFixed(1));
}

/** 휠 · 트랙패드: 굴린 만큼 부드럽게 (5% 단위) */
export function zoomWheel(z: number, deltaY: number): number {
  return clampZoom(Math.round(z * Math.exp(-deltaY * 0.0025) * 20) / 20);
}

/** 두 손가락 벌리기 · 오므리기: 시작 배율 × 손가락 사이 거리 비율 (5% 단위) */
export function zoomPinch(start: number, ratio: number): number {
  return clampZoom(Math.round(start * ratio * 20) / 20);
}

/** 화면에 맞추기: 도식 전체가 무대 안에 들어오는 배율 (10% 단위로 내림) */
export function zoomFit(stageW: number, stageH: number, viewW: number, viewH: number): number {
  const z = Math.min((stageW - 48) / viewW, (stageH - 48) / viewH);
  return clampZoom(Math.floor(z * 10) / 10);
}
