import { describe, expect, it } from 'vitest';
import { visibleParts } from './partFold';

const list = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}` }));
const ids = (xs: { id: string }[]) => xs.map((x) => x.id).join(',');

describe('파츠 칩 접기', () => {
  it('6개 이하는 모두 보인다', () => {
    expect(ids(visibleParts(list(6), 'p6'))).toBe('p1,p2,p3,p4,p5,p6');
  });
  it('7개부터 앞 5개만 보인다', () => {
    expect(ids(visibleParts(list(12), 'p2'))).toBe('p1,p2,p3,p4,p5');
  });
  it('고른 파츠가 뒤쪽이면 다섯째 자리에 넣는다', () => {
    expect(ids(visibleParts(list(12), 'p9'))).toBe('p1,p2,p3,p4,p9');
  });
});
