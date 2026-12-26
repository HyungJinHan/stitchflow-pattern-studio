import { describe, expect, it } from 'vitest';
import { pageNumbers, pageOf } from './paging';

const list = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('pageOf', () => {
  it('자리와 마지막 쪽', () => {
    expect(pageOf(list(22), 1, 12)).toMatchObject({ page: 1, pages: 2, from: 1, to: 12 });
    expect(pageOf(list(22), 2, 12)).toMatchObject({ items: list(22).slice(12), from: 13, to: 22 });
  });
  it('딱 맞으면 한 쪽, 비었으면 0', () => {
    expect(pageOf(list(12), 1, 12).pages).toBe(1);
    expect(pageOf([], 3, 12)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0 });
  });
  it('지워서 쪽이 없어지면 마지막 쪽', () => expect(pageOf(list(12), 2, 12).page).toBe(1));
});

describe('pageNumbers', () => {
  it('5쪽까지는 모두', () => expect(pageNumbers(2, 5)).toEqual([1, 2, 3, 4, 5]));
  it('넘으면 다섯 자리 — 지금 쪽은 늘 보인다', () => {
    expect(pageNumbers(1, 7)).toEqual([1, 2, 3, null, 7]);
    expect(pageNumbers(4, 7)).toEqual([1, null, 4, null, 7]);
    expect(pageNumbers(6, 7)).toEqual([1, null, 5, 6, 7]);
    for (const pages of [6, 7, 20]) for (let p = 1; p <= pages; p++) expect(pageNumbers(p, pages)).toContain(p);
  });
});
