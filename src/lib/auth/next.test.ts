import { describe, expect, it } from 'vitest';
import { safeNext } from './next';

const O = 'https://stitch.monique.co.kr';

describe('로그인 뒤 돌아갈 주소', () => {
  it('이 사이트 안의 주소는 그대로', () => {
    expect(safeNext('/projects/abc?share=1#x', O)).toBe(`${O}/projects/abc?share=1#x`);
    expect(safeNext('/', O)).toBe(`${O}/`);
  });
  it.each(['//example.com', '/\\example.com', '/\t/example.com', '/\n/example.com', 'https://example.com', 'javascript:alert(1)', '\\\\example.com', '', null])('%j 는 첫 화면으로', (n) => {
    expect(safeNext(n, O)).toBe('/');
  });
  it('점으로 돌아가는 주소도 «//» 로 시작하는 주소를 돌려주지 않는다', () => {
    expect(new URL(safeNext('/.//example.com', O), O).origin).toBe(O);
  });
});
