import { describe, expect, it } from 'vitest';
import { englishName, fromEnglish } from './english';
import { parsePattern } from './parser';
import { validatePattern } from './validate';

const counts = (lines: string[], shape: 'circle' | 'flat' = 'circle') => {
  const p = parsePattern(lines.join('\n'));
  return { p, n: validatePattern(p, { shape, join: 'spiral' }).rounds.map((r) => r.stitches) };
};

describe('영어 도안 읽기', () => {
  it('한국어 줄 · 메모 줄은 그대로 둔다', () => {
    expect(fromEnglish('1단: 매직링에 짧은뜨기 6코 (6코)')).toBeNull();
    expect(fromEnglish('# memo sc')).toBeNull();
    expect(parsePattern('1단: 짧은뜨기 6코 (6코)').english).toBeUndefined();
  });

  it('Rnd · MR · inc · (sc, inc) x 6 · (18)', () => {
    const { p, n } = counts(['Start: MR', 'Rnd 1: 6 sc in MR (6)', 'Rnd 2: inc x 6 (12)', 'Rnd 3: (sc, inc) x 6 (18)', 'Rnd 4: (sc 2, inc) x 6 (24)', 'Rnd 5: 24 dc (24)']);
    expect(p.english).toBe(true);
    expect(p.start.type).toBe('magic');
    expect(p.warnings).toEqual([]);
    expect(n).toEqual([6, 12, 18, 24, 24]);
  });

  it('반복 · 한 바퀴 · 2 sc in next st · BLO · 마무리 줄', () => {
    const { p, n } = counts([
      'Magic ring',
      'Rnd 1: 6 sc into magic ring. (6 sts)',
      'Rnd 2: 2 sc in each st around - 12 sts',
      'Rnd 3: *sc in next st, 2 sc in next st; rep from * 5 more times (18)',
      'Rnd 4: sc in each st around in BLO (18)',
      'Rnd 5: [sc 1, sc2tog] x 6 (12)',
      'Fasten off, leave a long tail.',
    ]);
    expect(p.warnings).toEqual([]);
    expect(n).toEqual([6, 12, 18, 18, 12]);
    expect(p.rounds[3].tokens.every((t) => t.sym === 'sc_blo')).toBe(true);
  });

  it('Round · R · Rnds 4-6 · FPdc · sl st to join · 기둥 사슬', () => {
    const { p, n } = counts(['Round 1: ch 3, 11 dc in ring (12)', 'Round 2: *sc in next st, inc* repeat 6 times (18)', 'R3: sc2tog x 9 (9)', 'Rnds 4-6: sc around (9)', 'Row 7: BLO sc 9 (9)', 'Rnd 8: FPdc 9, sl st to join (9)']);
    expect(p.warnings).toEqual([]);
    expect(n).toEqual([12, 18, 9, 9, 9, 9, 9, 9]);
    expect(p.rounds[7].tokens[0].sym).toBe('fpdc');
  });

  it('평면: Foundation ch · 2nd ch from hook · ch 1, turn · counts as dc', () => {
    const { p, n } = counts(['Foundation: ch 11', 'Row 1: sc in 2nd ch from hook and each ch across, turn (10)', 'Row 2: ch 1, sc 10, turn (10)', 'Rows 3-5: ch 3 (counts as dc), dc 9 (10)'], 'flat');
    expect(p.start).toMatchObject({ type: 'chain', chains: 11 });
    expect(p.warnings).toEqual([]);
    expect(n).toEqual([10, 10, 10, 10, 10]);
  });

  it('모르는 말은 그 줄에 알려 준다', () => {
    const p = parsePattern('Rnd 1: 6 sc in MR (6)\nRnd 2: wiggle 6 (12)');
    expect(p.warnings.some((w) => w.line === 2)).toBe(true);
  });

  it('기호표 영어 이름', () => {
    expect(englishName('sc')).toBe('sc');
    expect(englishName('dec')).toBe('sc2tog');
    expect(englishName('sc_blo')).toBe('BLO sc');
    expect(englishName('sknot')).toBeNull();
  });
});
