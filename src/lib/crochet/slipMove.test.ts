import { describe, expect, it } from 'vitest';
import { compactLines } from './compact';
import { replaceStitch } from './edit';
import { computeLayout, type LayoutOptions } from './layout';
import { parsePattern } from './parser';
import { setRowFrom, setRowMove } from './startFrom';
import { validatePattern } from './validate';

// 단 앞 빼뜨기로 자리 옮기기 «빼뜨기 2코로 이동,» (체크리스트 4, 목업 3)
const CIRCLE = '시작: 원형뜨기\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n3단: 빼뜨기 2코로 이동, (짧은뜨기 1, 늘리기) x 6 (18코)\n4단: 짧은뜨기 18코 (18코)';
const TUBE = '시작: 사슬 12코 원형코, 오른쪽에서 9코째부터\n1단: 짧은뜨기 12코 (12코)\n2단: 짧은뜨기 12코 (12코)\n3단: 빼뜨기 3코로 이동, 짧은뜨기 12코 (12코)\n4단: 짧은뜨기 12코 (12코)';
const J: LayoutOptions = { shape: 'circle', join: 'joined' };
const A: LayoutOptions = { shape: 'flat', join: 'joined', flatDir: 'round' };

describe('빼뜨기로 자리 옮기기: 읽기', () => {
  it('여러 말투를 읽고 이동 빼뜨기는 그 단 코로 세지 않는다', () => {
    for (const line of ['빼뜨기 2코로 이동, ', '빼뜨기 2코 이동 후 ', '빼뜨기로 2코 이동하고 ', '빼뜨기 2코로 사슬 구멍까지 이동, ', '빼뜨기 2코만큼 이동: ']) {
      const p = parsePattern(`시작: 원형뜨기\n1단: 짧은뜨기 6코 (6코)\n2단: ${line}짧은뜨기 6코 (6코)`);
      expect(p.warnings).toEqual([]);
      expect(p.rounds[1].moveBy).toBe(2);
      expect(p.rounds[1].tokens.every((t) => t.sym === 'sc')).toBe(true);
    }
    const r = validatePattern(parsePattern(CIRCLE), J);
    expect(r.ok).toBe(true);
    expect(r.rounds.map((x) => x.stitches)).toEqual([6, 12, 18, 18]);
  });

  it('단 가운데 «빼뜨기 2코» 는 그대로 그 단의 코', () => {
    const p = parsePattern('시작: 원형뜨기\n1단: 짧은뜨기 6코 (6코)\n2단: 짧은뜨기 4코, 빼뜨기 2코');
    expect(p.rounds[1].moveBy).toBeUndefined();
    expect(p.rounds[1].tokens.filter((t) => t.sym === 'sl')).toHaveLength(2);
  });

  it('도식에서 코를 고치거나 줄여 쓰기를 해도 이동 문구가 남는다', () => {
    const p = parsePattern(CIRCLE);
    const next = replaceStitch({ text: CIRCLE, colors: {} }, 3, 0, 'hdc');
    expect(next.text).toContain('4단');
    expect(next.text).toMatch(/3단: 빼뜨기 2코로 이동, /);
    expect(parsePattern(next.text).rounds[2].moveBy).toBe(2);
    expect(p.rounds[2].moveBy).toBe(2);
    const long = '시작: 원형뜨기\n1단: 짧은뜨기 6코 (6코)\n2단: 빼뜨기 1코로 이동, 짧은뜨기 1, 늘리기 1, 짧은뜨기 1, 늘리기 1, 짧은뜨기 1, 늘리기 1, 짧은뜨기 1, 늘리기 1, 짧은뜨기 1, 늘리기 1, 짧은뜨기 1, 늘리기 1 (18코)';
    const lines = compactLines(long);
    expect(parsePattern(lines.join('\n')).rounds[1].moveBy).toBe(1);
  });
});

describe('빼뜨기로 자리 옮기기: 그림', () => {
  it('원형: 이전 단 코 머리에 빼뜨기 2개, 3 · 4단 기둥이 옮긴 자리로', () => {
    const plain = computeLayout(parsePattern(CIRCLE.replace('빼뜨기 2코로 이동, ', '')), J);
    const l = computeLayout(parsePattern(CIRCLE), J);
    expect(l.rounds[2].moves).toHaveLength(2);
    expect(l.rounds[1].moves).toBeUndefined();
    // 기둥(첫 기둥 사슬)이 12시에서 벗어나고, 4단도 같은 쪽
    const t3 = l.rounds[2].turning[0];
    const p3 = plain.rounds[2].turning[0];
    expect(Math.abs(t3.x - p3.x)).toBeGreaterThan(5);
    expect(Math.sign(l.rounds[3].turning[0].x)).toBe(Math.sign(t3.x));
  });

  it('둘레뜨기: 3단은 이전 단 9코째에서 ← 3코 = 12코째, 4단도 12코째', () => {
    const l = computeLayout(parsePattern(TUBE), A);
    expect(l.rounds.map((r) => r.seamHandle!.from)).toEqual([9, 9, 12, 12]);
    expect(l.rounds[2].moves).toHaveLength(3);
    expect(l.rounds[2].seamHandle!.move).toEqual({ prevFrom: 9 });
    expect(l.rounds[3].seamHandle!.move).toBeUndefined();
    expect(validatePattern(parsePattern(TUBE), A).ok).toBe(true);
  });

  it('사각 모티브도 읽고 이동 빼뜨기를 그린다', () => {
    const sq = '시작: 원형뜨기\n1단: (한길긴뜨기 3, 사슬 2) x 4 (12코)\n2단: 빼뜨기 2코로 사슬 구멍까지 이동, (한길긴뜨기 3, 사슬 2, 한길긴뜨기 3, 사슬 1) x 4';
    const p = parsePattern(sq);
    expect(p.warnings).toEqual([]);
    const l = computeLayout(p, { shape: 'square', join: 'joined' });
    expect(l.rounds[1].moves).toHaveLength(2);
  });
});

describe('빼뜨기로 자리 옮기기: 기둥 끌기로 고치기 (둘레뜨기)', () => {
  it('이동 코 수를 바꾸고, 0 이면 지운다 · 단 이름 «(N코째부터)» 는 그대로', () => {
    expect(setRowMove(TUBE, 4, 5)).toContain('3단: 빼뜨기 5코로 이동, 짧은뜨기 12코 (12코)');
    expect(setRowMove(TUBE, 4, null)).toContain('3단: 짧은뜨기 12코 (12코)');
    expect(setRowMove(TUBE, 3, 2)).toContain('2단: 빼뜨기 2코로 이동, 짧은뜨기 12코 (12코)');
    const own = setRowFrom(TUBE, 4, 5);
    expect(setRowMove(own, 4, 1)).toContain('3단 (5코째부터): 빼뜨기 1코로 이동, 짧은뜨기 12코');
    expect(setRowMove('메모 한 줄', 1, 2)).toBe('메모 한 줄');
  });
});
