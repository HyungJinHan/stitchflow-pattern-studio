import { describe, expect, it } from 'vitest';
import type { ProjectSummary } from '@/lib/crochet/summary';
import { filterProjects, galleryStats } from './gallery';

const item = (id: string, title: string, updatedAt: string, parts: string[], pieces: number, photo = false): ProjectSummary => ({
  id,
  title,
  updatedAt,
  photoUrl: photo ? `/p/${id}` : null,
  thumbUrl: photo ? `/p/${id}?t` : null,
  preview: null,
  digest: {
    kinds: parts.length,
    pieces,
    totalStitches: 0,
    hasError: false,
    parts: parts.map((name, i) => ({ id: `${id}${i}`, name, qty: 1, shape: 'circle', rounds: 1, lastStitches: 6, hasError: false })),
  } as ProjectSummary['digest'],
});

const items = [
  item('a', '곰 인형', '2026-12-01', ['머리', '팔'], 3, true),
  item('b', '가방', '2026-12-10', ['바닥'], 1),
  item('c', '토끼', '2026-12-05', ['귀', '머리', '몸통'], 5),
];

describe('작품 목록', () => {
  it('기본은 최근 수정순, 원본은 그대로', () => {
    expect(filterProjects(items, '', 'recent').map((p) => p.id)).toEqual(['b', 'c', 'a']);
    expect(items.map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });
  it('이름순 · 파츠 많은 순', () => {
    expect(filterProjects(items, '', 'title').map((p) => p.title)).toEqual(['가방', '곰 인형', '토끼']);
    expect(filterProjects(items, '', 'parts').map((p) => p.id)).toEqual(['c', 'a', 'b']);
  });
  it('작품 이름과 파츠 이름으로 찾는다', () => {
    expect(filterProjects(items, ' 머리 ', 'recent').map((p) => p.id)).toEqual(['c', 'a']);
    expect(filterProjects(items, '가방', 'recent').map((p) => p.id)).toEqual(['b']);
    expect(filterProjects(items, '없음', 'recent')).toEqual([]);
  });
  it('요약 숫자', () => {
    expect(galleryStats(items)).toEqual({ projects: 3, photos: 1, kinds: 6, pieces: 9 });
    expect(galleryStats([])).toEqual({ projects: 0, photos: 0, kinds: 0, pieces: 0 });
  });
});
