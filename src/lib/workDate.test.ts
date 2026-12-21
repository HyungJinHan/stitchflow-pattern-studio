import { describe, expect, it } from 'vitest';
import { formatDate, keepOldDate, monthCells, parseLooseDate } from './workDate';

const now = new Date(2026, 11, 21);

describe('뜬 날 날짜', () => {
  it('예전에 글로 적은 날짜를 읽는다', () => {
    expect(parseLooseDate('2026-12-10', now)).toBe('2026-12-10');
    expect(parseLooseDate('2026. 12. 10.', now)).toBe('2026-12-10');
    expect(parseLooseDate('2026.12.10 (목)', now)).toBe('2026-12-10');
    expect(parseLooseDate('2026년 12월 10일 목요일', now)).toBe('2026-12-10');
    expect(parseLooseDate('12/10', now)).toBe('2026-12-10');
    expect(parseLooseDate('3월 5일', now)).toBe('2026-03-05');
  });
  it('못 읽는 글 · 없는 날은 null', () => {
    expect(parseLooseDate('12월 말쯤', now)).toBeNull();
    expect(parseLooseDate('2026-02-30', now)).toBeNull();
    expect(parseLooseDate('', now)).toBeNull();
  });
  it('요일까지 붙여 보인다', () => {
    expect(formatDate('2026-12-10')).toBe('26.12.10 (목)');
    expect(formatDate('2027-03-05')).toBe('27.03.05 (금)');
  });
  it('달력 칸: 2026년 12월은 화요일에 시작해 31일까지', () => {
    const c = monthCells(2026, 12);
    expect(c.slice(0, 3)).toEqual([null, null, 1]);
    expect(c.at(-1)).toBe(31);
  });
  it('못 읽은 글은 메모 끝에 붙인다', () => {
    expect(keepOldDate('5단부터 실 바꿈', '예전에 적은 시작한 날', '12월 말쯤')).toBe('5단부터 실 바꿈\n예전에 적은 시작한 날: 12월 말쯤');
    expect(keepOldDate(undefined, 'a', 'b')).toBe('a: b');
  });
});
