import { afterEach, describe, expect, it } from 'vitest';
import { addCustomCopies, arrangeParts, customOf, nameConflict, newPart, setCustomLibrary, usedCustomSymbols } from './custom';
import { alignPart, centerParts, snapGuides } from './custom';
import { parsePattern } from './parser';
import { STITCHES } from './stitches';
import { serializePattern } from './serialize';
import type { CustomSymbol, ProjectData } from './types';
import { validatePattern } from './validate';
import { customSymbolSchema, projectDataSchema } from '../schemas';

const pillar: CustomSymbol = {
  id: 'u_pillar01',
  name: '기둥 한길긴뜨기',
  short: '기둥한길',
  kind: 'parts',
  parts: arrangeParts([newPart('ch'), newPart('dc')], 'side'),
  consume: 1,
  produce: 1,
  height: 3,
  group: '',
};
const letterA: CustomSymbol = { ...pillar, id: 'u_letter01', name: '특수뜨기 A', short: 'A특수', kind: 'letter', parts: [], letter: 'A', desc: '설명', consume: 1, produce: 2 };

afterEach(() => setCustomLibrary([]));

describe('내 기호 (목업 16)', () => {
  it('등록하면 서술형 도안에서 짧은 이름 · 이름으로 읽고 콧수를 센다', () => {
    setCustomLibrary([pillar, letterA]);
    const p = parsePattern('시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 기둥한길 6코 (6코)\n3단: (A특수 1, 기둥 한길긴뜨기 1) x 3 (9코)');
    expect(p.rounds[1].tokens.map((t) => t.sym)).toEqual(Array(6).fill('u_pillar01'));
    expect(p.rounds[2].tokens.filter((t) => t.sym === 'u_letter01')).toHaveLength(3);
    const r = validatePattern(p, { shape: 'circle', join: 'joined' });
    expect(r.rounds.map((x) => x.status)).toEqual(['ok', 'ok', 'ok']);
  });

  it('글로 되돌려도 같은 기호로 읽힌다', () => {
    setCustomLibrary([pillar]);
    const p = parsePattern('시작: 매직링\n1단: 기둥한길 6코 (6코)');
    const text = serializePattern(p.start, p.rounds);
    expect(parsePattern(text).rounds[0].tokens.every((t) => t.sym === 'u_pillar01')).toBe(true);
  });

  it('목록에서 빼면 읽지 않지만, 작품 복사본이 있으면 그대로 읽고 그린다', () => {
    setCustomLibrary([pillar]);
    expect(STITCHES.u_pillar01).toBeTruthy();
    setCustomLibrary([]);
    expect(STITCHES.u_pillar01).toBeUndefined();
    addCustomCopies([pillar]);
    expect(customOf('u_pillar01')?.short).toBe('기둥한길');
    expect(parsePattern('1단: 기둥한길 2코').rounds[0].tokens[0].sym).toBe('u_pillar01');
  });

  it('작품에 쓴 내 기호만 저장할 복사본으로 모은다', () => {
    setCustomLibrary([pillar, letterA]);
    const data: ProjectData = {
      activePartId: 'a',
      parts: [{ id: 'a', name: '몸통', qty: 1, shape: 'circle', join: 'joined', text: '시작: 매직링\n1단: 기둥한길 6코', colors: {} }],
    };
    expect(usedCustomSymbols(data).map((s) => s.id)).toEqual(['u_pillar01']);
    expect(projectDataSchema.parse({ ...data, symbols: usedCustomSymbols(data) }).symbols).toHaveLength(1);
  });

  it('이름이 앱 기호나 다른 내 기호와 겹치면 알려 준다', () => {
    expect(nameConflict('한길', null, [])).toBe('한길긴뜨기');
    expect(nameConflict('기둥 두길', null, [pillar])).toBeNull();
    expect(nameConflict('기둥한길', null, [pillar])).toBe('기둥 한길긴뜨기');
    expect(nameConflict('기둥한길', pillar.id, [pillar])).toBeNull();
  });

  it('앱 기호 이름과 겹치는 이름은 등록해도 앱 기호로 읽는다', () => {
    setCustomLibrary([{ ...pillar, short: '한길긴뜨기' }]);
    expect(parsePattern('1단: 한길긴뜨기 3코').rounds[0].tokens[0].sym).toBe('dc');
  });

  it('붙이는 방법: 옆에 · 겹치기 · 위아래', () => {
    const parts = [newPart('ch'), newPart('dc')];
    const side = arrangeParts(parts, 'side');
    expect(side[0].x).toBeLessThan(side[1].x);
    expect(side.every((p) => p.y === 0)).toBe(true);
    expect(arrangeParts(parts, 'overlap').every((p) => p.x === 0 && p.y === 0)).toBe(true);
    const stack = arrangeParts(parts, 'stack');
    expect(stack[0].y).toBeGreaterThan(stack[1].y);
  });

  it('저장 형식을 검사한다 (id · 조각 기호)', () => {
    expect(customSymbolSchema.safeParse(pillar).success).toBe(true);
    expect(customSymbolSchema.safeParse({ ...pillar, id: 'pillar' }).success).toBe(false);
    expect(customSymbolSchema.safeParse({ ...pillar, parts: [{ ...newPart('dc'), sym: 'u_x' }] }).success).toBe(false);
  });
});

describe('맞춤 (목업 18)', () => {
  const dc = { sym: 'dc' as const, x: 3, y: -2, scale: 1, rot: 0 };
  it('좌우 · 위아래 · 바닥', () => {
    expect(alignPart(dc, 'x').x).toBe(0);
    expect(alignPart(dc, 'y').y).toBe(0);
    expect(alignPart(dc, 'base').y).toBe(0);
    expect(alignPart({ ...dc, sym: 'sl' }, 'base').y).toBe(5);
  });
  it('기울여도 실제 아래 끝을 바닥에 맞춘다', () => {
    // 한길(폭 10 · 높이 18)을 90° 눕히면 높이가 10 → 가운데가 바닥에서 5 위
    expect(alignPart({ ...dc, rot: 90 }, 'base').y).toBe(4);
    expect(alignPart({ ...dc, rot: 30 }, 'base').y).toBeLessThan(0);
  });
  it('전체 가운데로는 간격을 지킨다', () => {
    const out = centerParts([{ ...dc, x: 2 }, { ...dc, x: 12 }]);
    expect(out.map((p) => p.x)).toEqual([-5, 5]);
  });
  it('끌 때 가까우면 붙는다', () => {
    expect(snapGuides(dc, 0.5, 0.5)).toEqual({ x: 0, y: 0, gx: true, gy: true });
    expect(snapGuides(dc, 4, -5)).toMatchObject({ x: 4, y: -5, gx: false, gy: false });
  });
});

describe('기호 색', () => {
  const base = { id: 'u_color1', name: '색기호', short: '색기호', kind: 'parts', parts: [{ sym: 'dc', x: 0, y: 0, scale: 1, rot: 0, color: '#dc2626' }], consume: 1, produce: 1, height: 3, group: '' };
  it('조각마다, 글자 기호는 통째로 색을 저장한다', () => {
    expect(customSymbolSchema.parse(base).parts[0].color).toBe('#dc2626');
    expect(customSymbolSchema.parse({ ...base, kind: 'letter', letter: '가', parts: [], color: '#2563eb' }).color).toBe('#2563eb');
    expect(customSymbolSchema.safeParse({ ...base, color: 'red' }).success).toBe(false);
  });
});
