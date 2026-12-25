import { describe, expect, it } from 'vitest';
import { setCustomLibrary } from './custom';
import { computeLayout } from './layout';
import { tightness } from './layout/room';
import { parsePattern } from './parser';
import { RoundedRectTrack } from './track';

const oval = (text: string, join: 'joined' | 'spiral' = 'joined') => computeLayout(parsePattern(text), { shape: 'oval', join });
const TEXT = '시작: 사슬 8코\n1단: 한길긴뜨기 22코\n2단: 한길긴뜨기 28코\n3단: 한길긴뜨기 34코';

describe('타원: 코가 한 바퀴에 고르게 퍼진다', () => {
  it('바깥 단에서도 곧은 쪽에 몰리지 않는다', () => {
    for (const r of oval(TEXT).rounds) {
      const g = r.stitches.slice(1).map((s, i) => Math.hypot(s.x - r.stitches[i].x, s.y - r.stitches[i].y));
      expect(Math.min(...g)).toBeGreaterThan(10);
      // 곧은 쪽과 둥근 끝이 만나는 자리는 실제 도안처럼 조금 더 벌어진다
      expect(Math.max(...g) / Math.min(...g)).toBeLessThan(2);
    }
  });
  it('기둥 사슬은 단마다 한 줄로 서고, 빼뜨기는 그 바로 옆에 붙는다', () => {
    const xs = oval(TEXT).rounds.flatMap((r) => r.turning.map((c) => c.x));
    for (const x of xs) expect(x).toBeCloseTo(xs[0], 5);
    for (const r of oval(TEXT).rounds) expect(Math.hypot(r.slip!.x - xs[0], r.slip!.y - r.turning[2].y)).toBeLessThan(13);
  });
  it('빼뜨기로 옮긴 단도 기둥 사슬이 휘지 않는다', () => {
    const t = oval('시작: 사슬 8코\n1단: 한길긴뜨기 22코\n2단: 빼뜨기 3코로 이동, 한길긴뜨기 28코').rounds[1].turning;
    const cross = (t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[1].y - t[0].y) * (t[2].x - t[0].x);
    expect(cross).toBeCloseTo(0, 5);
  });
  it('u 변환: 갔다가 돌아오면 제자리이고 방향이 같다', () => {
    const t = new RoundedRectTrack(50, 7, 7, 'topRight', true);
    for (const u of [0, 0.1, 0.33, 0.5, 0.77, 0.99]) {
      expect(t.convert(t.convert(u, 5, 80), 80, 5)).toBeCloseTo(u, 6);
      const [a, b] = [t.at(u, 5), t.at(t.convert(u, 5, 80), 80)];
      expect(b.nx).toBeCloseTo(a.nx, 6);
      expect(b.ny).toBeCloseTo(a.ny, 6);
    }
  });
  it('나선 타원 · 짧은 사슬에서도 좌표가 유한하다', () => {
    for (const c of [1, 2, 5]) for (const r of oval(`시작: 사슬 ${c}코\n1단: 짧은뜨기 10코\n2단: 짧은뜨기 14코`, 'spiral').rounds) for (const s of r.stitches) expect(Number.isFinite(s.x + s.y)).toBe(true);
  });
});

describe('타원: 실제 도안처럼 곧은 쪽은 줄을 맞춘다', () => {
  /** 단마다 똑바로 선 코의 x (위쪽만) */
  const columns = (text: string, join: 'joined' | 'spiral' = 'joined') =>
    oval(text, join).rounds.map((r) => r.stitches.filter((s) => Math.abs(s.rot) < 0.01 && !s.standing).map((s) => Math.round(s.x)));
  const inc = '한길긴뜨기 늘리기 1번';
  const fan = `(${inc}, 한길긴뜨기 1코, ${inc}) x 3`;

  it('기둥포함 한길긴뜨기 타원: 단마다 같은 자리에 9코', () => {
    const L = columns(`시작: 사슬 11코
1단: 기둥포함 한길긴뜨기 27코
2단: 기둥포함 한길긴뜨기 10코, 한길긴뜨기 3코 늘려뜨기 3번, 한길긴뜨기 11코, 한길긴뜨기 3코 늘려뜨기 3번
3단: 기둥포함 한길긴뜨기 10코, ${fan}, 한길긴뜨기 11코, ${fan}`);
    for (const x of L) expect(x).toEqual([80, 60, 40, 20, 0, -20, -40, -60, -80]);
  });
  it.each(['joined', 'spiral'] as const)('첫 코가 끝 코에서 시작하는 타원도 줄이 맞는다 (%s)', (join) => {
    const L = columns(`시작: 사슬 9코
1단: 짧은뜨기 7코, 짧은뜨기 3코 늘려뜨기 1번, 짧은뜨기 6코, 짧은뜨기 늘리기 1번
2단: 짧은뜨기 늘리기 1번, 짧은뜨기 6코, 짧은뜨기 늘리기 3번, 짧은뜨기 6코, 짧은뜨기 늘리기 2번`, join);
    for (const x of L) expect(x).toEqual([50, 30, 10, -10, -30, -50]);
  });
  it('콧수만 적은 단은 늘어난 코를 두 끝에 나눈다', () => {
    for (const x of columns(TEXT)) expect(x).toEqual([50, 30, 10, -10, -30, -50]);
  });
  it('곧은 쪽에서 늘리는 단은 줄을 맞추지 않고 고르게 놓는다', () => {
    const r = oval('시작: 사슬 8코\n1단: 짧은뜨기 18코\n2단: 짧은뜨기 늘리기 18번\n3단: 짧은뜨기 36코').rounds[2];
    const g = r.stitches.slice(1).map((s, i) => Math.hypot(s.x - r.stitches[i].x, s.y - r.stitches[i].y));
    expect(Math.min(...g)).toBeGreaterThan(9);
  });
});

describe('타원: 넓은 내 기호', () => {
  it('짧은 사슬에 넓은 기호만 이어도 곧은 쪽 · 둥근 끝 모두 닿지 않는다', () => {
    const p = (sym: 'fpdc' | 'ch', x: number, rot: number, n?: number) => ({ sym, x, y: 0, scale: 1, rot, ...(n ? { n } : {}) });
    setCustomLibrary([{ id: 'u_v', name: '앞걸브이', short: '앞걸브이', kind: 'parts', parts: [p('fpdc', -5, -15), p('ch', 6, 15, 3)], consume: 1, produce: 1, height: 3, group: '' }]);
    const near = Math.min(...tightness(oval('시작: 사슬 5코\n1단: 앞걸브이 16코\n2단: 앞걸브이 22코')));
    setCustomLibrary([]);
    expect(near).toBeGreaterThanOrEqual(3.5);
  });
});
