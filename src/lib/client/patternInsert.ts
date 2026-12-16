import type { StitchId } from '@/lib/crochet/types';

// 기호 팔레트 → 서술형 도안 글에 넣기 (문의 #40, 12-15 형진님 권장안)
//  - 서술형 도안 칸에 커서가 있을 때 기호를 누르면 커서 자리에 뜨기 이름을 넣는다
//  - 커서가 없으면 예전처럼 도식에 찍을 도구로 고른다

/** 서술형 도안 칸 표시 (팔레트가 «글 쓰는 중» 인지 알아볼 때) */
export const PATTERN_TEXT_ATTR = 'data-pattern-text';
const EVENT = 'stitchflow:insert-stitch';

/** 지금 서술형 도안 칸에 커서가 있는가 */
export function patternTextFocused(): boolean {
  const el = typeof document !== 'undefined' ? document.activeElement : null;
  return !!el && el.hasAttribute(PATTERN_TEXT_ATTR);
}

/** 서술형 도안 칸에 뜨기를 넣어 달라고 알린다 (칸에 커서가 있을 때만 true) */
export function requestInsertStitch(sym: StitchId): boolean {
  if (!patternTextFocused()) return false;
  window.dispatchEvent(new CustomEvent<StitchId>(EVENT, { detail: sym }));
  return true;
}

/** 서술형 도안 칸이 넣기 요청을 듣는다 */
export function onInsertStitch(fn: (sym: StitchId) => void): () => void {
  const h = (e: Event) => fn((e as CustomEvent<StitchId>).detail);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}

/** 커서 앞 글에 따라 넣을 말 앞에 붙일 구분 (줄 처음 · 띄어쓰기 · 여는 괄호 뒤는 없음, «1단:» 뒤는 띄어쓰기, 나머지는 쉼표) */
export function insertSeparator(before: string): string {
  if (before === '' || /[\s([{（]$/.test(before)) return '';
  if (/[:：]$/.test(before)) return ' ';
  return ', ';
}

const CARET = 'stitchflow:pattern-caret';

/** 되돌리기 뒤 서술형 도안 칸의 커서를 pos 로 (focus: 입력란에 포커스도 줄지) */
export function requestPatternCaret(pos: number, focus: boolean) {
  window.dispatchEvent(new CustomEvent<{ pos: number; focus: boolean }>(CARET, { detail: { pos, focus } }));
}

/** 서술형 도안 칸이 커서 옮기기 요청을 듣는다 */
export function onPatternCaret(fn: (pos: number, focus: boolean) => void): () => void {
  const h = (e: Event) => {
    const d = (e as CustomEvent<{ pos: number; focus: boolean }>).detail;
    fn(d.pos, d.focus);
  };
  window.addEventListener(CARET, h);
  return () => window.removeEventListener(CARET, h);
}
