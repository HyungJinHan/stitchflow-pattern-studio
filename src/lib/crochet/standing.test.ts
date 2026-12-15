import { describe, expect, it } from 'vitest';
import { replaceStitch } from './edit';
import { computeLayout } from './layout';
import { parsePattern } from './parser';
import { serializePattern } from './serialize';
import { validatePattern } from './validate';

// 문의 #75 — «기둥포함» = 기둥 사슬을 그 단 첫 코 1개로 센다
const INQUIRY = '시작: 원형뜨기\n1단: 기둥포함 한길긴뜨기 11(12코)\n2단: (기둥포함  앞걸어뜨기)x11(12코)';

describe('기둥포함', () => {
  it('문의 도안: 기둥 1코 + 적힌 코로 읽고 콧수가 맞는다', () => {
    const p = parsePattern(INQUIRY);
    expect(p.warnings).toEqual([]);
    const [r1, r2] = p.rounds;
    expect(r1.tokens).toHaveLength(12);
    expect(r1.tokens[0]).toEqual({ sym: 'dc', standing: true });
    expect(r1.tokens.slice(1).every((t) => t.sym === 'dc' && !t.standing)).toBe(true);
    expect(r2.tokens[0]).toEqual({ sym: 'dc', standing: true });
    expect(r2.tokens.slice(1).map((t) => t.sym)).toEqual(Array(11).fill('fpdc'));
    // 기둥이 첫 코 자리에 들어가니 따로 그리는 기둥 사슬은 없다
    expect(p.rounds.map((r) => r.turningChains)).toEqual([0, 0]);
    const rep = validatePattern(p, { shape: 'circle', join: 'joined' });
    expect(rep.rounds.map((r) => [r.stitches, r.status])).toEqual([[12, 'ok'], [12, 'ok']]);
  });

  it('적힌 콧수 안에 기둥이 들어 있으면 첫 코를 기둥으로 본다', () => {
    const p = parsePattern('시작: 원형뜨기\n1단: 한길긴뜨기 12코 (기둥 포함) (12코)');
    expect(p.warnings).toEqual([]);
    expect(p.rounds[0].tokens).toHaveLength(12);
    expect(p.rounds[0].tokens[0].standing).toBe(true);
  });

  it('높이에 맞는 기둥: 긴뜨기 = 사슬 2, 짧은뜨기 기둥 없는 단은 그대로', () => {
    const p = parsePattern('시작: 원형뜨기\n1단: 기둥포함 긴뜨기 7 (8코)\n2단: 짧은뜨기 8 (8코)');
    expect(p.rounds[0].tokens[0]).toEqual({ sym: 'hdc', standing: true });
    expect(p.rounds[1].turningChains).toBe(1);
    const layout = computeLayout(p, { shape: 'circle', join: 'joined' });
    expect(layout.rounds[0].turning).toHaveLength(0);
    expect(layout.rounds[0].stitches[0].standing).toBe(2);
    expect(layout.rounds[0].stitches[1].standing).toBeUndefined();
  });

  it('글 ↔ 도식 왕복: 기둥포함이 유지되고, 기둥 자리를 바꾸면 빠진다', () => {
    const p = parsePattern(INQUIRY);
    const text = serializePattern(p.start, p.rounds);
    expect(text).toContain('1단: 기둥포함 한길긴뜨기 11코 (12코)');
    expect(parsePattern(text).rounds.map((r) => r.tokens.length)).toEqual([12, 12]);
    const edited = replaceStitch({ text: INQUIRY, colors: {} }, 0, 0, 'sc');
    expect(edited.text).toContain('1단: 짧은뜨기 1코, 한길긴뜨기 11코 (12코)');
  });
});

describe('걸어뜨기 이름 (문의 #70)', () => {
  it('앞 · 뒤를 적은 걸어뜨기만 읽는다', () => {
    expect(parsePattern('앞걸어뜨기 1, 뒤걸어뜨기 1').rounds[0].tokens.map((x) => x.sym)).toEqual(['fpdc', 'bpdc']);
  });
  it('앞 · 뒤 없는 «걸어뜨기» · «앞코 걸어뜨기» 는 앞걸어뜨기로 읽지 않고 경고한다 (다른 동작)', () => {
    for (const w of ['걸어뜨기', '앞코걸어뜨기', '뒤코 걸어뜨기']) {
      const p = parsePattern(`1단: 짧은뜨기 5, ${w} 1`);
      expect(p.rounds[0].tokens.map((x) => x.sym), w).toEqual(Array(5).fill('sc'));
      expect(p.warnings.map((x) => x.msg).join(), w).toContain('해석하지 못한 부분');
    }
  });
});
