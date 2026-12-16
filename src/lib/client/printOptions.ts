/** 인쇄 설정 — 범위 · 배치 · 서술형 도안 · 완성 사진. 범위 말고는 마지막에 고른 것을 기억한다 */
export interface PrintOptions {
  /** 모든 파츠 / 지금 파츠만 */
  scope: 'all' | 'part';
  /** 나란히: 도식 왼쪽 · 글 오른쪽 / 위아래: 도식 위 · 글 아래 전체 너비 */
  layout: 'side' | 'stack';
  /** 적힌 그대로 / 반복 줄여서 (코 순서가 원문과 같은 줄만) */
  text: 'raw' | 'compact';
  /** 완성 사진 넣기 (지금 파츠만 인쇄할 때는 넣지 않는다) */
  photo: boolean;
}

export const DEFAULT_PRINT: PrintOptions = { scope: 'all', layout: 'stack', text: 'raw', photo: true };

const KEY = 'stitchflow:printOptions';

export function loadPrintOptions(): PrintOptions {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<PrintOptions> | null;
    return {
      ...DEFAULT_PRINT,
      ...(v?.layout === 'side' || v?.layout === 'stack' ? { layout: v.layout } : {}),
      ...(v?.text === 'raw' || v?.text === 'compact' ? { text: v.text } : {}),
      ...(typeof v?.photo === 'boolean' ? { photo: v.photo } : {}),
    };
  } catch {
    return DEFAULT_PRINT;
  }
}

export function savePrintOptions(o: PrintOptions) {
  try {
    const { layout, text, photo } = o;
    localStorage.setItem(KEY, JSON.stringify({ layout, text, photo }));
  } catch {
    // 저장 공간을 못 쓰면 이번 한 번만 쓴다
  }
}
