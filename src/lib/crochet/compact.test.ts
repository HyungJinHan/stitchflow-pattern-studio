import { describe, expect, it } from 'vitest';
import { compactLines } from './compact';

const long = [
  '시작: 원형뜨기',
  '1단: 기둥포함 한길긴뜨기 11코 (12코)',
  '2단: 기둥포함 (한길긴뜨기 1, 앞걸어뜨기 1 한 코에) x 12 (24코)',
  `3단: 기둥포함 한길긴뜨기 1코, 한길긴뜨기 앞걸어뜨기 1코, ${Array(11).fill('한길긴뜨기 늘리기 1번, 한길긴뜨기 앞걸어뜨기 1코').join(', ')} (36코)`,
  '# 3단 마지막: 앞코를 바늘에 걸고 다음 코로',
  `4단: 기둥포함 ${Array(12).fill('한길긴뜨기 늘리기 1번, 한길긴뜨기 앞걸어뜨기 1코').join(', ').replace(/앞걸어뜨기 1코, 한길긴뜨기 늘리기/g, '앞걸어뜨기 1코, 한길긴뜨기 1코, 한길긴뜨기 늘리기')} (48코)`,
].join('\n');

describe('compactLines — 인쇄용 반복 줄여서', () => {
  const out = compactLines(long);

  it('풀어 쓴 단은 반복 묶음 한 줄로', () => {
    expect(out[3]).toBe('3단: 기둥포함 (한길긴뜨기 늘리기 1, 한길긴뜨기 앞걸어뜨기 1) x 12 (36코)');
    expect(out[5].length).toBeLessThan(90);
    expect(out[5]).toMatch(/x 12 \(48코\)$/);
  });

  it('시작 줄 · 메모 줄 · 이미 짧은 줄은 그대로', () => {
    expect(out[0]).toBe('시작: 원형뜨기');
    expect(out[1]).toBe('1단: 기둥포함 한길긴뜨기 11코 (12코)');
    expect(out[4]).toBe('# 3단 마지막: 앞코를 바늘에 걸고 다음 코로');
    expect(out).toHaveLength(long.split('\n').length);
  });

  it('해석하지 못한 글이 있으면 아무 줄도 바꾸지 않는다', () => {
    const bad = `${long}\n5단: 알 수 없는 뜨기 3코`;
    expect(compactLines(bad)).toEqual(bad.split('\n'));
  });
});
