/**
 * 완성 사진 경로·주소 규칙 (서버 저장소 둘이 함께 쓴다).
 *
 * 사진을 올릴 때마다 새 이름(p-<시각>)으로 저장하고, 그 이름을 주소의 ?v= 로 쓴다.
 * 사진이 바뀌어야만 주소가 바뀌므로 브라우저는 한 번 받은 사진을 오래 캐시해도 된다.
 * 썸네일은 같은 이름 뒤에 -thumb 를 붙여 저장한다. 예전 이름(cover 등)에는 썸네일이 없다.
 */

export type PhotoSize = 'full' | 'thumb';

/** 목록 카드용 썸네일 긴 변(px) */
export const THUMB_SIDE = 480;

/** 새 사진 이름 (확장자 없음) */
export function newPhotoName(now = Date.now()): string {
  return `p-${now.toString(36)}`;
}

/** 경로에서 확장자를 뺀 파일 이름 = 사진 버전 */
export function photoVersion(path: string): string {
  const base = path.slice(path.lastIndexOf('/') + 1);
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(0, dot) : base;
}

/** 이 사진에 썸네일이 함께 저장돼 있는가 */
export function hasThumb(path: string): boolean {
  return photoVersion(path).startsWith('p-');
}

/** 사진 경로 → 썸네일 경로 (확장자는 jpg) */
export function thumbPathOf(path: string): string {
  const dir = path.slice(0, path.lastIndexOf('/') + 1);
  return `${dir}${photoVersion(path)}-thumb.jpg`;
}

/** 화면에서 쓸 사진·썸네일 주소 */
export function photoUrls(id: string, path: string | null): { photoUrl: string | null; thumbUrl: string | null } {
  if (!path) return { photoUrl: null, thumbUrl: null };
  const v = encodeURIComponent(photoVersion(path));
  const photoUrl = `/api/projects/${id}/photo?v=${v}`;
  return { photoUrl, thumbUrl: hasThumb(path) ? `${photoUrl}&size=thumb` : photoUrl };
}

/** 주소의 버전이 지금 사진과 같을 때만 오래 캐시한다 */
export function photoCacheControl(requested: string | null, current: string): string {
  return requested === current ? 'private, max-age=31536000, immutable' : 'private, no-cache';
}
