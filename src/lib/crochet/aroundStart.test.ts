import { describe, expect, it } from 'vitest';
import { deleteStitch, replaceStitch } from './edit';
import { computeLayout } from './layout';
import { parsePattern, symbolSegments } from './parser';
import { serializePattern } from './serialize';
import { validatePattern } from './validate';

const TUBE = '시작: 사슬 12코 원형코, 오른쪽에서 9코째부터\n1단: 짧은뜨기 12코 (12코)\n2단 (5코째부터): 짧은뜨기 12코 (12코)\n3단: 짧은뜨기 12코 (12코)';
const around = (text: string) => computeLayout(parsePattern(text), { shape: 'flat', join: 'joined', flatDir: 'round' });

describe('둘레뜨기 시작 줄', () => {
  it('«사슬 12코 원형코» 는 매직링이 아니라 사슬 고리', () => {
    expect(parsePattern('시작: 사슬 12코 원형코\n1단: 짧은뜨기 12코').start).toEqual({ type: 'chain', chains: 12, closed: true });
    expect(parsePattern('시작: 사슬 8코로 원형 만들기\n1단: 짧은뜨기 8코').start).toMatchObject({ type: 'chain', chains: 8, closed: true });
    expect(parsePattern('시작: 원형코\n1단: 짧은뜨기 6코').start.type).toBe('magic');
    expect(parsePattern('시작: 사슬 10코\n1단: 짧은뜨기 10코').start).toEqual({ type: 'chain', chains: 10 });
  });

  it('기본 시작 자리 — 여러 말투', () => {
    for (const how of ['오른쪽에서 9코째부터', '9코째부터', '9번째 코에서 시작', '오른쪽 끝에서 9코째부터']) {
      const p = parsePattern(`시작: 사슬 12코 원형코, ${how}\n1단: 짧은뜨기 12코`);
      expect(p.start, how).toMatchObject({ type: 'chain', chains: 12, closed: true, from: 9 });
      expect(p.warnings, how).toEqual([]);
    }
  });

  it('단별 시작 자리 — «2단 (5코째부터):» · «2단: 5코째부터, …»', () => {
    const p = parsePattern(TUBE);
    expect(p.warnings).toEqual([]);
    expect(p.rounds.map((r) => r.from)).toEqual([undefined, 5, undefined]);
    expect(parsePattern('시작: 사슬 12코 원형코\n1단: 짧은뜨기 12코\n2단: 5코째부터, 짧은뜨기 12코').rounds[1]).toMatchObject({ from: 5, tokens: expect.any(Array) });
    expect(validatePattern(p, { shape: 'flat', join: 'joined' }).ok).toBe(true);
  });

  it('글로 되돌려도 시작 자리가 남는다', () => {
    const p = parsePattern(TUBE);
    const again = parsePattern(serializePattern(p.start, p.rounds));
    expect(again.start).toEqual(p.start);
    expect(again.rounds.map((r) => r.from)).toEqual([undefined, 5, undefined]);
  });

  it('도식에서 다른 단을 고쳐도 단별 시작 문구는 그대로', () => {
    const text = '시작: 사슬 12코 원형코\n1단: 짧은뜨기 12코\n2단: 짧은뜨기 12코\n3단 (5코째부터): 짧은뜨기 12코';
    const next = deleteStitch({ text, colors: {} }, 0, 0).text;
    expect(next.split('\n')[3]).toBe('3단 (5코째부터): 짧은뜨기 12코');
    const changed = replaceStitch({ text, colors: {} }, 2, 0, 'hdc').text;
    expect(changed.split('\n')[3].startsWith('3단 (5코째부터): ')).toBe(true);
  });

  it('기호 보기: «2단 (5코째부터):» 를 단 번호로', () => {
    expect(symbolSegments('2단 (5코째부터): 짧은뜨기 12코')[0]).toEqual({ kind: 'round', text: '2단 (5코째부터):' });
  });
});

describe('computeLayout - 둘레뜨기(펼친 그림)', () => {
  it('오른쪽 끝에서 시작하면 편도뜨기처럼 ← 로 고르게', () => {
    const l = around('시작: 사슬 12코 원형코\n1단: 짧은뜨기 12코');
    const xs = l.rounds[0].stitches.map((s) => s.x);
    expect(xs.every((x, i) => i === 0 || x < xs[i - 1])).toBe(true);
    expect(l.rounds[0].turning[0].x).toBeGreaterThan(Math.max(...xs));
  });

  it('9코째부터: 기둥이 9번째 기초 사슬 옆, 첫 코는 그 왼쪽, 마지막 코는 그 오른쪽', () => {
    const l = around('시작: 사슬 12코 원형코, 오른쪽에서 9코째부터\n1단: 짧은뜨기 12코');
    const f = l.foundation;
    const seam = l.rounds[0].turning[0].x;
    // 기둥(이음선)은 8번째와 9번째 기초 사슬 사이
    expect(seam).toBeLessThan(f[7].x);
    expect(seam).toBeGreaterThan(f[8].x);
    const st = l.rounds[0].stitches;
    expect(st[0].x).toBeLessThan(seam);
    expect(st[st.length - 1].x).toBeGreaterThan(seam);
    // 기초 사슬 칸 위에 그대로 선다 (첫 코 ≈ 9번째 기초 사슬)
    expect(Math.abs(st[0].x - f[8].x)).toBeLessThan(8);
  });

  it('단별 시작 자리: 그 단만 이음선이 옮겨 간다', () => {
    const l = around(TUBE);
    const seams = l.rounds.map((r) => r.turning[0].x);
    expect(seams[0]).toBe(seams[2]);
    expect(seams[1]).toBeGreaterThan(seams[0]);
    expect(l.seam?.points.split(' ')).toHaveLength(6);
  });

  it('늘리기 단이 있어도 기초 사슬 칸으로 센 자리에서 시작한다', () => {
    const l = around('시작: 사슬 6코 원형코, 4코째부터\n1단: 짧은뜨기 6코\n2단: 늘리기 6번 (12코)\n3단: 짧은뜨기 12코');
    const seams = l.rounds.map((r) => r.turning[0].x);
    expect(new Set(seams.map((x) => x.toFixed(1))).size).toBe(1);
    expect(l.rounds[2].stitches).toHaveLength(12);
  });

  it('범위 줄은 한 단으로 접어 그린다', () => {
    const l = around('시작: 사슬 12코 원형코, 3코째부터\n1~10단: 짧은뜨기 12코');
    expect(l.rounds).toHaveLength(1);
    expect(l.rounds[0].label.text).toBe('← 1~10');
  });
});
