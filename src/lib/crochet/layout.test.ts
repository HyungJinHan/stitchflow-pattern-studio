import { describe, expect, it } from 'vitest';
import { computeLayout } from './layout';
import { parsePattern } from './parser';

const circle = '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)';

describe('computeLayout - 원형', () => {
  const layout = computeLayout(parsePattern(circle), { shape: 'circle', join: 'joined' });

  it('모든 좌표가 유한하다', () => {
    for (const r of layout.rounds) for (const s of r.stitches) {
      expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
    }
  });

  it('기둥 사슬은 단 높이만큼 12시 이음선(x=0) 위에 세로로 선다', () => {
    for (const r of layout.rounds) {
      expect(r.turning).toHaveLength(1);
      for (const c of r.turning) {
        expect(Math.abs(c.x)).toBeLessThan(0.01);
        expect(c.y).toBeLessThan(0);
      }
    }
  });

  it('바깥 단으로 갈수록 기둥 사슬이 위로 올라간다', () => {
    const ys = layout.rounds.map((r) => r.turning[0].y);
    expect(ys[1]).toBeLessThan(ys[0]);
    expect(ys[2]).toBeLessThan(ys[1]);
  });

  it('모든 단이 빼뜨기로 닫힌다', () => {
    expect(layout.rounds.every((r) => r.slip !== null)).toBe(true);
  });

  it('빼뜨기는 단이 커져도 맨 위 기둥 사슬 바로 옆에 붙는다 (이슈 #7)', () => {
    for (const r of layout.rounds) {
      const top = r.turning.at(-1)!;
      const dist = Math.hypot(r.slip!.x - top.x, r.slip!.y - top.y);
      expect(dist).toBeLessThan(12);
      expect(r.slip!.x).toBeGreaterThan(0); // 이음선 오른쪽(마지막 코 쪽), 단 번호는 왼쪽
      expect(r.label.x).toBeLessThan(0);
    }
  });

  it('2단의 늘리기는 1단 각 코와 같은 방향(각도)에 놓인다', () => {
    const angle = (s: { x: number; y: number }) => Math.atan2(s.y, s.x);
    layout.rounds[0].stitches.forEach((p, i) => {
      expect(Math.abs(angle(layout.rounds[1].stitches[i]) - angle(p))).toBeLessThan(0.15);
    });
  });

  it('첫 코는 이음선 왼쪽(반시계 방향)에서 시작한다', () => {
    expect(layout.rounds[0].stitches[0].x).toBeLessThan(0);
  });

  it('기둥 사슬 옆 빈 공간은 바깥 단에서도 코 간격 정도로 유지된다 (이슈 #7)', () => {
    const lines = ['시작: 매직링', '1단: 짧은뜨기 6코 (6코)', '2단: 늘리기 6번 (12코)'];
    for (let k = 1; k <= 8; k++) lines.push(`${k + 2}단: (짧은뜨기 ${k}, 늘리기 1) x 6 (${(k + 2) * 6}코)`);
    const big = computeLayout(parsePattern(lines.join('\n')), { shape: 'circle', join: 'joined' });
    // 12시(위쪽)에서 시계 방향으로 잰 각도 0~2π
    const fromTop = (s: { x: number; y: number }) => (Math.atan2(s.x, -s.y) + 2 * Math.PI) % (2 * Math.PI);
    for (const r of big.rounds) {
      const n = r.stitches.length;
      const pitch = (2 * Math.PI) / (n + 1);
      const angles = r.stitches.map(fromTop);
      const nearRight = Math.min(...angles);
      const nearLeft = 2 * Math.PI - Math.max(...angles);
      expect(nearRight).toBeLessThan(pitch * 1.5);
      expect(nearLeft).toBeLessThan(pitch * 1.5);
    }
  });

  it('늘리기가 많아도 한 단의 코가 겹치지 않는다', () => {
    const lines = ['시작: 매직링', '1단: 짧은뜨기 6코 (6코)', '2단: 늘리기 6번 (12코)'];
    for (let k = 1; k <= 8; k++) lines.push(`${k + 2}단: (짧은뜨기 ${k}, 늘리기 1) x 6 (${(k + 2) * 6}코)`);
    const big = computeLayout(parsePattern(lines.join('\n')), { shape: 'circle', join: 'joined' });
    for (const r of big.rounds) {
      const ss = r.stitches;
      for (let i = 1; i < ss.length; i++) {
        expect(Math.hypot(ss[i].x - ss[i - 1].x, ss[i].y - ss[i - 1].y)).toBeGreaterThan(9);
      }
    }
  });
});

describe('computeLayout - 나선뜨기', () => {
  it('기둥 사슬 없이 처음에 시작 표시 하나 · 단마다 눈금 · 끝에 마무리 빼뜨기 하나', () => {
    const l = computeLayout(parsePattern(circle), { shape: 'circle', join: 'spiral' });
    const last = l.rounds.length - 1;
    expect(l.rounds.every((r) => r.turning.length === 0 && r.tick)).toBe(true);
    expect(l.rounds.every((r, i) => !!r.marker === (i === 0) && !!r.slip === (i === last))).toBe(true);
  });

  it('사각 모티브는 예전처럼 단마다 시작 표시 (동심 고리)', () => {
    const l = computeLayout(parsePattern(circle), { shape: 'square', join: 'spiral' });
    expect(l.rounds.every((r) => r.turning.length === 0 && r.slip === null && r.marker && !r.tick)).toBe(true);
  });
});

describe('computeLayout - 평면', () => {
  const l = computeLayout(parsePattern('시작: 사슬 6코\n짧은뜨기 6코\n짧은뜨기 6코\n한길긴뜨기 6코'), {
    shape: 'flat',
    join: 'joined',
  });

  it('홀수 단은 오른쪽, 짝수 단은 왼쪽에 기둥 사슬', () => {
    const mid = l.foundation.reduce((n, c) => n + c.x, 0) / l.foundation.length;
    expect(l.rounds[0].turning[0].x).toBeGreaterThan(mid);
    expect(l.rounds[1].turning[0].x).toBeLessThan(mid);
    expect(l.rounds[2].turning).toHaveLength(3);
  });

  it('홀수 단 첫 코는 오른쪽 끝, 짝수 단 첫 코는 왼쪽 끝', () => {
    const r1 = l.rounds[0].stitches;
    const r2 = l.rounds[1].stitches;
    expect(r1[0].x).toBeGreaterThan(r1[r1.length - 1].x);
    expect(r2[0].x).toBeLessThan(r2[r2.length - 1].x);
    // 2단 첫 코는 1단 마지막 코 위
    expect(r2[0].x).toBeCloseTo(r1[r1.length - 1].x, 5);
  });

  it('평면에는 빼뜨기 마무리가 없다', () => {
    expect(l.rounds.every((r) => r.slip === null)).toBe(true);
  });
});

describe('computeLayout - 평면 편도뜨기', () => {
  const text = '시작: 사슬 6코\n짧은뜨기 6코\n짧은뜨기 6코\n한길긴뜨기 6코';
  const l = computeLayout(parsePattern(text), { shape: 'flat', join: 'joined', flatDir: 'oneway' });
  const mid = l.foundation.reduce((n, c) => n + c.x, 0) / l.foundation.length;

  it('모든 단의 기둥 사슬이 오른쪽에 있고 화살표가 ←', () => {
    for (const r of l.rounds) {
      expect(r.turning[0].x).toBeGreaterThan(mid);
      expect(r.label.text.startsWith('←')).toBe(true);
    }
  });

  it('모든 단의 첫 코가 오른쪽 끝, 윗단 첫 코는 아랫단 첫 코 위', () => {
    for (const r of l.rounds) {
      const st = r.stitches;
      expect(st[0].x).toBeGreaterThan(st[st.length - 1].x);
    }
    expect(l.rounds[1].stitches[0].x).toBeCloseTo(l.rounds[0].stitches[0].x, 5);
    expect(l.rounds[2].stitches[5].x).toBeCloseTo(l.rounds[1].stitches[5].x, 5);
  });

  it('flatDir 가 없으면 왕복뜨기와 같다', () => {
    const turn = computeLayout(parsePattern(text), { shape: 'flat', join: 'joined' });
    const explicit = computeLayout(parsePattern(text), { shape: 'flat', join: 'joined', flatDir: 'turn' });
    expect(explicit).toEqual(turn);
    expect(turn.rounds[1].label.text.endsWith('→')).toBe(true);
  });
});

describe('computeLayout - 평면 범위 줄 접기 (#127)', () => {
  const text = '시작: 사슬 6코\n1단: 짧은뜨기 6코\n2~9단: 짧은뜨기 6코\n10단: 한길긴뜨기 6코';
  for (const flatDir of ['oneway', 'turn'] as const) {
    const l = computeLayout(parsePattern(text), { shape: 'flat', join: 'joined', flatDir });
    it(`${flatDir}: 범위 줄은 한 단으로 그리고 «2~9» 로 적는다`, () => {
      expect(l.rounds.map((r) => r.number)).toEqual([1, 2, 10]);
      expect(l.rounds[1].last).toEqual({ r: 8, number: 9 });
      expect(l.rounds[1].label.text).toMatch(/2~9/);
      expect(l.rounds[0].last).toBeUndefined();
      // 접은 단 바로 위에 다음 단
      expect(l.rounds[2].stitches[0].y).toBeLessThan(l.rounds[1].stitches[0].y);
      expect(l.rounds[1].stitches[0].y - l.rounds[2].stitches[0].y).toBeLessThan(60);
    });
  }
  it('왕복: 짝수 개 범위(2~9단) 다음 10단은 2단과 반대 방향인 짝수 단 규칙 그대로', () => {
    const l = computeLayout(parsePattern(text), { shape: 'flat', join: 'joined' });
    expect(l.rounds[1].label.text).toBe('2~9 →');
    expect(l.rounds[2].label.text).toBe('10 →');
  });
});

describe('computeLayout - 타원형', () => {
  it('기초 사슬을 가로로 놓고 그 둘레를 돈다', () => {
    const l = computeLayout(
      parsePattern('시작: 사슬 6코\n1단: 늘리기 1, 짧은뜨기 4, 3코 늘리기 1, 짧은뜨기 4, 늘리기 1 (16코)'),
      { shape: 'oval', join: 'joined' },
    );
    expect(l.foundation).toHaveLength(6);
    expect(new Set(l.foundation.map((c) => c.y)).size).toBe(1);
    const ys = l.rounds[0].stitches.map((s) => s.y);
    expect(Math.min(...ys)).toBeLessThan(0);
    expect(Math.max(...ys)).toBeGreaterThan(0);
  });
});

describe('computeLayout - 사각 모티브 모서리', () => {
  /** 사슬 묶음 가운데 좌표들 (단 r) */
  const chainCenters = (text: string, r: number) => {
    const layout = computeLayout(parsePattern(text), { shape: 'square', join: 'joined' });
    const st = layout.rounds[r].stitches;
    const out: { x: number; y: number }[] = [];
    for (let i = 0; i < st.length; i++) {
      if (st[i].sym !== 'ch') continue;
      let j = i;
      while (j + 1 < st.length && st[j + 1].sym === 'ch') j++;
      out.push({ x: (st[i].x + st[j].x) / 2, y: (st[i].y + st[j].y) / 2 });
      i = j;
    }
    return { layout, out };
  };
  /** 꼭짓점(대각선) 위에 있는가: |x| 와 |y| 가 거의 같다 */
  const onDiagonal = (p: { x: number; y: number }) => Math.abs(Math.abs(p.x) - Math.abs(p.y)) < 0.25 * Math.max(Math.abs(p.x), Math.abs(p.y));

  it('«(한길긴뜨기 3, 사슬 2) x 4»: 사슬이 네 꼭짓점에 온다', () => {
    const { out } = chainCenters('시작: 매직링\n1단: (한길긴뜨기 3, 사슬 2) x 4\n2단: (한길긴뜨기 5, 사슬 2) x 4', 1);
    expect(out).toHaveLength(4);
    for (const p of out) expect(onDiagonal(p)).toBe(true);
    // 네 사분면에 하나씩
    expect(new Set(out.map((p) => `${Math.sign(p.x)}${Math.sign(p.y)}`)).size).toBe(4);
  });

  it('«(한길긴뜨기 2, 사슬 2, 한길긴뜨기 2) x 4»: 이음선은 윗변 가운데, 사슬은 꼭짓점', () => {
    const { layout, out } = chainCenters('시작: 매직링\n1단: (한길긴뜨기 2, 사슬 2, 한길긴뜨기 2) x 4', 0);
    for (const p of out) expect(onDiagonal(p)).toBe(true);
    expect(Math.abs(layout.rounds[0].turning[0].x)).toBeLessThan(0.01);
  });

  it('반복 없이 풀어 쓴 사슬 묶음 4개도 꼭짓점에 온다', () => {
    const { out } = chainCenters(
      '시작: 매직링\n1단: (한길긴뜨기 3, 사슬 2) x 4\n2단: 한길긴뜨기 5, 사슬 2, 한길긴뜨기 5, 사슬 2, 한길긴뜨기 5, 사슬 2, 한길긴뜨기 5, 사슬 2',
      1,
    );
    expect(out).toHaveLength(4);
    for (const p of out) expect(onDiagonal(p)).toBe(true);
  });

  it('반복 한 묶음 안에서는 가장 긴 사슬이 모서리, 짧은 사슬은 변 가운데', () => {
    const { out } = chainCenters('시작: 매직링\n1단: (한길긴뜨기 3, 사슬 2) x 4\n2단: (한길긴뜨기 3, 사슬 1, 한길긴뜨기 3, 사슬 2) x 4', 1);
    expect(out).toHaveLength(8);
    const corners = out.filter(onDiagonal);
    expect(corners).toHaveLength(4);
  });

  it('마지막 모서리 사슬은 오른쪽 위 꼭짓점, 기둥 사슬은 꼭짓점을 지나 윗변에 선다 (겹치지 않게)', () => {
    const text = '시작: 매직링\n1단: (한길긴뜨기 3, 사슬 2) x 4\n2단: (한길긴뜨기 5, 사슬 2) x 4\n3단: (한길긴뜨기 7, 사슬 2) x 4';
    for (const r of [0, 1, 2]) {
      const { layout, out } = chainCenters(text, r);
      const last = out[3];
      expect(last.x).toBeGreaterThan(0);
      expect(last.y).toBeLessThan(0);
      expect(onDiagonal(last)).toBe(true);
      for (const c of layout.rounds[r].turning) {
        // 윗변 쪽: 꼭짓점보다 왼쪽(x 가 작다)이고 |y| > |x|
        expect(c.x).toBeLessThan(last.x);
        expect(Math.abs(c.y)).toBeGreaterThan(Math.abs(c.x));
      }
      // 기둥 사슬(맨 위)과 모서리 사슬 사이가 기호 하나(9px) 이상 떨어진다
      const top = layout.rounds[r].turning[layout.rounds[r].turning.length - 1];
      const chs = layout.rounds[r].stitches.filter((s) => s.sym === 'ch').slice(-2);
      for (const ch of chs) expect(Math.hypot(ch.x - top.x, ch.y - top.y)).toBeGreaterThan(9);
    }
  });

  it('모서리 사슬은 아치로 눕고, 꼭짓점 가까운 코는 부채꼴로 기울고, 변 가운데 코는 곧게 선다', () => {
    const text = '시작: 매직링\n1단: (한길긴뜨기 3, 사슬 2) x 4\n2단: (한길긴뜨기 5, 사슬 2) x 4\n3단: (한길긴뜨기 9, 사슬 2) x 4';
    const layout = computeLayout(parsePattern(text), { shape: 'square', join: 'joined' });
    const st = layout.rounds[2].stitches;
    const tilt = (rot: number) => Math.abs((((rot % 90) + 135) % 90) - 45); // 0 = 변과 수직, 45 = 대각선
    // 모서리 사슬 2코는 서로 다른 방향 (원호를 따라 돈다)
    const ch = st.filter((x) => x.sym === 'ch');
    expect(Math.abs(ch[0].rot - ch[1].rot)).toBeGreaterThan(10);
    // 둘째 변 9코(첫 모서리 사슬 다음): 양 끝 코는 기울고 가운데 코는 곧다
    const side = st.slice(11, 20);
    expect(side.every((x) => x.sym === 'dc')).toBe(true);
    expect(tilt(side[0].rot)).toBeGreaterThan(10);
    expect(tilt(side[8].rot)).toBeGreaterThan(10);
    expect(tilt(side[4].rot)).toBeLessThan(1);
  });

  it('원형 도안에는 적용하지 않는다', () => {
    const text = '시작: 매직링\n1단: (한길긴뜨기 3, 사슬 2) x 4';
    const a = computeLayout(parsePattern(text), { shape: 'circle', join: 'joined' });
    expect(a.rounds[0].stitches.every((s) => Number.isFinite(s.x))).toBe(true);
  });
});

describe('computeLayout - 손볼 자리', () => {
  it('사각 모티브: 모서리가 없는 단도 아래 단의 이음선 방향을 이어 간다 (이음선이 꺾이지 않는다)', () => {
    const l = computeLayout(parsePattern('시작: 사슬 4코\n1단: *한길긴뜨기 3, 사슬 2* x 4 (12코)\n2단: 한길긴뜨기 20코 (21코)'), {
      shape: 'square',
      join: 'joined',
    });
    const angle = (r: number) => {
      const c = l.rounds[r].turning.at(-1)!;
      return Math.atan2(c.y, c.x);
    };
    expect(Math.abs(angle(1) - angle(0))).toBeLessThan(0.05);
  });

  it('단 번호가 코 기호와 겹치지 않는다 (코가 촘촘한 타원)', () => {
    const l = computeLayout(parsePattern('시작: 사슬 6코\n1단: 짧은뜨기 5코, 3코 늘리기 1, 짧은뜨기 4코, 늘리기 1 (14코)'), {
      shape: 'oval',
      join: 'joined',
    });
    for (const r of l.rounds) {
      const { x, y, text } = r.label;
      const hw = text.length * 3 + 1;
      for (const s of r.stitches) {
        const overlap = Math.abs(s.x - (x - hw)) < hw + 5 && Math.abs(s.y - (y - 3.5)) < 9.5;
        expect(overlap).toBe(false);
      }
    }
  });
});
