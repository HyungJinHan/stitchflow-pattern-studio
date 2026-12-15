import type { IssueSummary } from './api';

/**
 * 문의마다 마지막으로 본 개발자 답변 시각 (기기에 저장).
 * 문의 창(새 답변 점)과 도움말 메뉴(새 답변 수)가 같은 기록을 본다.
 * 바뀌면 같은 탭에는 CustomEvent, 다른 탭에는 storage 이벤트로 알린다.
 */
export const INQUIRY_SEEN_KEY = 'stitchflow:inquirySeen';
const SEEN_EVENT = 'stitchflow:inquiry-seen';
const LIST_EVENT = 'stitchflow:inquiry-list';

export type SeenMap = Record<string, string>;

export function readInquirySeen(): SeenMap {
  try {
    const v = JSON.parse(localStorage.getItem(INQUIRY_SEEN_KEY) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

export function writeInquirySeen(next: SeenMap) {
  try {
    localStorage.setItem(INQUIRY_SEEN_KEY, JSON.stringify(next));
  } catch {
    /* 저장 못 해도 화면은 바뀐다 */
  }
  window.dispatchEvent(new CustomEvent<SeenMap>(SEEN_EVENT, { detail: next }));
}

export function onInquirySeen(cb: (seen: SeenMap) => void): () => void {
  const local = (e: Event) => cb((e as CustomEvent<SeenMap>).detail);
  const other = (e: StorageEvent) => {
    if (e.key === INQUIRY_SEEN_KEY) cb(readInquirySeen());
  };
  window.addEventListener(SEEN_EVENT, local);
  window.addEventListener('storage', other);
  return () => {
    window.removeEventListener(SEEN_EVENT, local);
    window.removeEventListener('storage', other);
  };
}

/** 문의 창이 새로 불러온 목록을 배지에도 알린다 (따로 다시 묻지 않게) */
export function shareInquiryList(issues: IssueSummary[]) {
  window.dispatchEvent(new CustomEvent<IssueSummary[]>(LIST_EVENT, { detail: issues }));
}

export function onInquiryList(cb: (issues: IssueSummary[]) => void): () => void {
  const h = (e: Event) => cb((e as CustomEvent<IssueSummary[]>).detail);
  window.addEventListener(LIST_EVENT, h);
  return () => window.removeEventListener(LIST_EVENT, h);
}
