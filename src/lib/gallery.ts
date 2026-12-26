import type { ProjectSummary } from '@/lib/crochet/summary';

/** 작품 목록 정렬 */
export type GallerySort = 'recent' | 'title' | 'parts';

export const SORT_LABEL: Record<GallerySort, string> = {
  recent: '최근 수정순',
  title: '이름순',
  parts: '파츠 많은 순',
};

/** 목록 한 쪽의 작품 수 — PC 는 넓은 화면 세 줄, 휴대폰은 여섯 장 */
export const GALLERY_PAGE = { pc: 12, phone: 6 };

/** 작품 이름 · 파츠 이름으로 찾고 정렬한다 (원본 배열은 건드리지 않는다) */
export function filterProjects(items: ProjectSummary[], query: string, sort: GallerySort): ProjectSummary[] {
  const q = query.trim().toLowerCase();
  const list = q
    ? items.filter((p) => p.title.toLowerCase().includes(q) || p.digest.parts.some((x) => x.name.toLowerCase().includes(q)))
    : [...items];
  if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  else if (sort === 'parts') list.sort((a, b) => b.digest.pieces - a.digest.pieces);
  else list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return list;
}

/** 목록 위 요약 숫자 */
export function galleryStats(items: ProjectSummary[]) {
  return {
    projects: items.length,
    photos: items.filter((p) => p.photoUrl).length,
    kinds: items.reduce((n, p) => n + p.digest.kinds, 0),
    pieces: items.reduce((n, p) => n + p.digest.pieces, 0),
  };
}
