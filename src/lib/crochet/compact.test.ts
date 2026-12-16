import { describe, expect, it } from 'vitest';
import { compactChanges, compactLines, sameStitches } from './compact';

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

  it('반복을 묶는 게 아니라 적어 둔 말만 빠지는 줄은 그대로', () => {
    const t = '시작: 원형뜨기\n1단: 매직링에 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)';
    expect(compactLines(t)).toEqual(t.split('\n'));
    const u = '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 짧은뜨기 늘리기 1번, 짧은뜨기 줄이기 1번, 짧은뜨기 늘리기 4번 (11코)';
    expect(compactLines(u)).toEqual(u.split('\n'));
  });

  it('해석하지 못한 글이 있으면 아무 줄도 바꾸지 않는다', () => {
    const bad = `${long}\n5단: 알 수 없는 뜨기 3코`;
    expect(compactLines(bad)).toEqual(bad.split('\n'));
  });
});

describe('compactChanges — 서술형 도안 «반복 줄여 쓰기» 미리보기', () => {
  const { changes, keptRounds, memo } = compactChanges(long);

  it('바뀌는 줄만 단 이름 · 전 · 후로', () => {
    expect(changes.map((c) => c.label)).toEqual(['3단', '4단']);
    expect(changes[0].index).toBe(3);
    expect(changes[0].before).toBe(long.split('\n')[3]);
  });

  it('그대로 두는 단 줄과 메모 줄 수', () => {
    expect(keptRounds).toEqual(['1단', '2단']);
    expect(memo).toBe(1);
  });

  it('골라서 일부만 바꿔도 같은 도안이다', () => {
    const lines = long.split('\n');
    lines[changes[1].index] = changes[1].after;
    expect(sameStitches(long, lines.join('\n'))).toBe(true);
    expect(sameStitches(long, long.replace('11코 (12코)', '10코 (11코)'))).toBe(false);
  });
});
