import { describe, expect, it } from 'vitest';
import { DEFAULT_KINDS, kindCounts, kindNameError, kindsSchema, moveTo, newKindId, KIND_ID } from './shopKinds';

describe('카테고리 이름', () => {
  it('빈 이름 · 「전체」 · 같은 이름은 안 된다', () => {
    for (const n of [' ', '전체', '인형 ']) expect(kindNameError(n, DEFAULT_KINDS)).not.toBeNull();
    expect(kindNameError('인형', DEFAULT_KINDS, 'c-doll')).toBeNull(); // 자기 이름 그대로
    expect(kindNameError('크리스마스', DEFAULT_KINDS)).toBeNull();
  });
  it('저장할 때도 같은 이름을 막고, 새 id 는 저장할 수 있는 모양이다', () => {
    expect(kindsSchema.safeParse(DEFAULT_KINDS).success).toBe(true);
    expect(kindsSchema.safeParse([...DEFAULT_KINDS, { id: 'c-xx', name: '인형' }]).success).toBe(false);
    expect(newKindId()).toMatch(KIND_ID);
  });
});

it('카테고리마다 작품 수', () => {
  expect([...kindCounts([{ id: 'a' }, { id: 'b' }, { id: 'c' }], { a: 'c-doll', b: 'c-doll', z: 'c-bag' })]).toEqual([['c-doll', 2]]);
});

describe('moveTo', () => {
  it('앞으로 · 뒤로 · 맨 앞으로', () => {
    expect(moveTo(['a', 'b', 'c', 'd'], 'd', 'a')).toEqual(['d', 'a', 'b', 'c']);
    expect(moveTo(['a', 'b', 'c', 'd'], 'a', 'c')).toEqual(['b', 'c', 'a', 'd']);
    expect(moveTo(['a', 'b'], 'a', 'x')).toEqual(['a', 'b']);
  });
});
