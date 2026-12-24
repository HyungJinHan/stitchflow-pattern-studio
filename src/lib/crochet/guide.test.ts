import { describe, expect, it } from 'vitest';
import { APP_CHAPTERS, APP_SECTIONS, GUIDE_CHAPTERS, GUIDE_SECTIONS, GUIDE_WARNINGS } from './guide';
import { parsePattern } from './parser';
import { validatePattern } from './validate';

// 예시 한 줄을 앞 단과 이어 붙여 읽는다 (단 번호가 앞 단을 전제하는 예시가 있으므로)
const prelude = (from: number, count: number) => {
  const lines = ['시작: 매직링', '1단: 짧은뜨기 6코 (6코)'];
  for (let r = 2; r < from; r++) lines.push(`${r}단: 짧은뜨기 ${count}코`);
  return lines;
};

describe('작성법 매뉴얼 예시', () => {
  for (const sec of GUIDE_SECTIONS) {
    for (const ex of sec.examples) {
      it(`${sec.title}: ${ex.code.split('\n')[0]}`, () => {
        // «시작:» 이 없는 예시는 앞에 1단을 붙여 읽는다
        const code = ex.code.startsWith('시작') ? ex.code : `시작: 매직링\n1단: 짧은뜨기 6코\n${ex.code}`;
        const p = parsePattern(code);
        expect(p.warnings).toEqual([]);
      });
    }
  }

  it('예시마다 콧수 검증이 통과한다 (앞 단을 맞춰 붙였을 때)', () => {
    const cases: [string, number, number][] = [
      ['3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)', 3, 12],
      ['4단: [짧은뜨기 2, 늘리기 1] 6회 반복 (24코)', 4, 18],
      ['5단: *짧은뜨기 3, 늘리기 1* x 6 (30코)', 5, 24],
      ['7~11단: 짧은뜨기 36코 (36코)', 7, 36],
      ['7~11단: 한 코에 짧은뜨기 하나씩', 7, 36],
      ['7단~11단: 짧은뜨기 36코 (36코)', 7, 36],
      ['7단~11: 짧은뜨기 36코 (36코)', 7, 36],
      ['6단: 뒷이랑 짧은뜨기 36코 (36코)', 6, 36],
    ];
    for (const [line, from, prev] of cases) {
      const text = [...prelude(from, prev), line].join('\n').replace('1단: 짧은뜨기 6코 (6코)', `1단: 짧은뜨기 ${prev}코`);
      const p = parsePattern(text);
      const rep = validatePattern(p, { shape: 'circle', join: 'joined' });
      expect(p.warnings, line).toEqual([]);
      expect(rep.rounds.every((r) => r.status === 'ok'), `${line} ${JSON.stringify(rep.rounds.map((r) => r.messages))}`).toBe(true);
    }
  });

  it('다리 잇기 예시는 다리 파트가 있으면 콧수 검증이 통과한다', () => {
    const legs: Record<string, { last: number; qty: number }> = { 다리: { last: 18, qty: 2 }, 왼다리: { last: 18, qty: 1 }, 오른다리: { last: 16, qty: 1 } };
    const ctx = { partInfo: (n: string) => legs[n] ?? null };
    const sec = GUIDE_SECTIONS.find((x) => x.id === 'join')!;
    for (const ex of sec.examples) {
      const p = parsePattern(ex.code, ctx);
      const rep = validatePattern(p, { shape: 'circle', join: 'spiral' });
      expect(p.warnings, ex.code).toEqual([]);
      expect(rep.ok && rep.rounds.every((r) => r.status === 'ok'), `${ex.code} ${JSON.stringify(rep.rounds.map((r) => r.messages))}`).toBe(true);
    }
  });

  it('경고 예시: 틀린 글은 경고가 나고 고친 글은 통과한다', () => {
    const pre = '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)\n';
    for (const w of GUIDE_WARNINGS.filter((x) => x.wrong && x.right)) {
      const bad = validatePattern(parsePattern(pre + w.wrong), { shape: 'circle', join: 'joined' });
      const good = validatePattern(parsePattern(pre + w.right), { shape: 'circle', join: 'joined' });
      expect(bad.rounds.at(-1)!.status).toBe('error');
      expect(good.rounds.at(-1)!.status).toBe('ok');
    }
  });
});

describe('작성법 ✗ · ✓ 비교', () => {
  const pre = '시작: 사슬 10코\n1단: 짧은뜨기 10코 (10코)\n';
  for (const sec of GUIDE_SECTIONS) {
    for (const c of sec.compare ?? []) {
      it(`${sec.title}: ${c.right}`, () => {
        // 틀린 글은 읽지 못해 주의가 뜨고, 고친 글은 그대로 읽힌다
        expect(parsePattern(pre + c.wrong).warnings.length, c.wrong).toBeGreaterThan(0);
        expect(parsePattern(pre + c.right).warnings, c.right).toEqual([]);
      });
    }
  }
});

describe('작성법 목차', () => {
  it('모든 섹션이 대목차 하나에 꼭 한 번 들어간다', () => {
    const ids = GUIDE_CHAPTERS.flatMap((c) => c.sections);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...GUIDE_SECTIONS.map((s) => s.id), 'stitches', 'warnings'].sort());
  });
});

describe('앱 사용법 목차 (12-21 매뉴얼 나누기)', () => {
  it('모든 칸이 대목차 하나에 꼭 한 번 들어가고, 작성법과 id 가 겹치지 않는다', () => {
    const ids = APP_CHAPTERS.flatMap((c) => c.sections);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(APP_SECTIONS.map((s) => s.id).sort());
    const pattern = new Set(GUIDE_SECTIONS.map((s) => s.id));
    expect(ids.filter((id) => pattern.has(id))).toEqual([]);
  });

  it('앱 사용법 예시도 경고 없이 읽힌다', () => {
    for (const sec of APP_SECTIONS) for (const ex of sec.examples) expect(parsePattern(ex.code).warnings, ex.code).toEqual([]);
  });
});
