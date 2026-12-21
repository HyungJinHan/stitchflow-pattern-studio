/**
 * 업데이트 후 첫 접속 공지 규칙 (형진님 결정 12-14)
 * - 기능 버전(x.Y.0 · X.0.0)이 올라갔으면 → 처음 들어왔을 때 「새 소식」 창을 한 번 띄운다
 * - 수정 버전(x.y.Z)만 올라갔으면 → 창 없이 도움말 버튼에 점 + 위 가운데 토스트 한 번 (12-18)
 * - 이미 본 버전이면 → 아무것도
 * 마지막으로 본 버전은 브라우저(localStorage)에 남긴다.
 */

export const SEEN_KEY = 'stitchflow:seenVersion';
/** 위 가운데 업데이트 토스트를 띄운 마지막 버전 (토스트는 버전마다 한 번 · 점은 「새 소식」을 열 때까지) */
export const TOASTED_KEY = 'stitchflow:toastedVersion';

export type Notice = 'dialog' | 'dot' | 'none';

function parse(v: string | null): [number, number, number] | null {
  const m = v?.match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** seen: 마지막으로 본 버전 (없거나 이상하면 처음 온 것으로 본다) */
export function noticeFor(seen: string | null, latest: string): Notice {
  const now = parse(latest);
  if (!now) return 'none';
  const was = parse(seen);
  if (!was) return 'dialog';
  if (now[0] !== was[0]) return now[0] > was[0] ? 'dialog' : 'none';
  if (now[1] !== was[1]) return now[1] > was[1] ? 'dialog' : 'none';
  return now[2] > was[2] ? 'dot' : 'none';
}

/** 수정 버전 점이 떠 있고 이 버전 토스트를 아직 안 띄웠으면 토스트 */
export function shouldToast(notice: Notice, toasted: string | null, latest: string): boolean {
  return notice === 'dot' && toasted !== latest;
}
