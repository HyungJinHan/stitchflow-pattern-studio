import { describe, expect, it } from 'vitest';
import { joinedInto, partContext } from './join';
import { computeLayout } from './layout';
import { parsePattern } from './parser';
import { serializePattern } from './serialize';
import type { Part } from './types';
import { validatePattern } from './validate';

const part = (id: string, name: string, qty: number, text: string): Part => ({ id, name, qty, shape: 'circle', join: 'spiral', text, colors: {} });

const leg = part('leg', '다리', 2, '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)');
const body = part('body', '몸통', 1, '시작: 다리 잇기 (다리, 사슬 3)\n1단: 한 코에 하나씩 (42코)');
const parts = [leg, body];

describe('다리 잇기', () => {
  it('시작 줄 변형을 모두 읽는다', () => {
    for (const line of ['시작: 다리 잇기 (다리, 사슬 3)', '시작: 다리 이어 시작 (다리, 사슬 3)', '시작: 다리 ×2 잇기, 사이 사슬 3']) {
      const p = parsePattern(line);
      expect(p.start).toMatchObject({ type: 'join', chains: 3, join: { names: ['다리'] } });
    }
    expect(parsePattern('시작: 다리 잇기 (왼다리 + 오른다리)').start).toMatchObject({ chains: 0, join: { names: ['왼다리', '오른다리'] } });
  });

  it('다리 파트 마지막 단으로 1단 콧수를 맞춘다 (18 × 2 + 3 × 2 = 42)', () => {
    const p = parsePattern(body.text, partContext(parts, body.id));
    expect(p.start.join?.legs).toEqual([18, 18]);
    expect(p.rounds[0].tokens).toHaveLength(42);
    expect(validatePattern(p, { shape: 'circle', join: 'spiral' }).ok).toBe(true);
  });

  it('1단 콧수가 이음 한 바퀴보다 많으면 오류', () => {
    const p = parsePattern('시작: 다리 잇기 (다리, 사슬 3)\n1단: 짧은뜨기 44코', partContext(parts, body.id));
    const r = validatePattern(p, { shape: 'circle', join: 'spiral' }).rounds[0];
    expect(r.status).toBe('error');
    expect(r.messages[0]).toContain('모두 42코');
  });

  it('안 맞으면 사이 사슬 수를 제안한다', () => {
    const msgs = (text: string) =>
      validatePattern(parsePattern(text, partContext(parts, body.id)), { shape: 'circle', join: 'spiral' }).rounds[0].messages;
    expect(msgs('시작: 다리 잇기 (다리, 사슬 3)\n1단: 짧은뜨기 44코')[1]).toContain('3코 → 4코');
    expect(msgs('시작: 다리 잇기 (다리, 사슬 3)\n1단: 짧은뜨기 38코')[1]).toContain('3코 → 1코');
    expect(msgs('시작: 다리 잇기 (다리, 사슬 3)\n1단: 짧은뜨기 36코')[1]).toContain('바로 이으면');
    expect(msgs('시작: 다리 잇기 (다리, 사슬 3)\n1단: 짧은뜨기 43코')[1]).toContain('사슬 3코(42코) 또는 4코(44코)');
    expect(msgs('시작: 다리 잇기 (다리, 사슬 3)\n1단: 짧은뜨기 30코')[1]).toContain('맞출 수 없습니다');
    expect(msgs('시작: 다리 잇기 (다리, 사슬 3)\n1단: 짧은뜨기 42코')).toEqual([]);
  });

  it('파트를 못 찾거나 수량이 1이면 알려 준다', () => {
    expect(parsePattern('시작: 다리 잇기 (발, 사슬 3)', partContext(parts, body.id)).warnings[0].msg).toContain('"발"');
    const one = [{ ...leg, qty: 1 }, body];
    expect(parsePattern(body.text, partContext(one, body.id)).warnings[0].msg).toContain('수량이 1개');
  });

  it('다리 파트에 이어지는 파트 이름을 찾는다', () => {
    expect(joinedInto(parts, leg)).toEqual(['몸통']);
    expect(joinedInto(parts, body)).toEqual([]);
  });

  it('편집 후에도 시작 줄을 지킨다', () => {
    const p = parsePattern(body.text);
    expect(serializePattern(p.start, p.rounds).split('\n')[0]).toBe('시작: 다리 잇기 (다리, 사슬 3)');
  });

  it('도안: 두 다리 점선 원과 사이 사슬을 그린다', () => {
    const p = parsePattern(body.text, partContext(parts, body.id));
    const l = computeLayout(p, { shape: 'circle', join: 'spiral' });
    expect(l.legs).toHaveLength(2);
    expect(l.legs![0].x).toBeGreaterThan(0);
    expect(l.legs![1].x).toBeLessThan(0);
    expect(l.foundation).toHaveLength(3);
    expect(l.magicRing).toBeNull();
    expect(l.rounds[0].stitches).toHaveLength(42);
  });
});

describe('다리가 아닌 잇기 «시작: 잇기 (원)»', () => {
  const read = (start: string, parts: Record<string, { last: number; qty: number }> = {}) => parsePattern(`${start}\n1단: 짧은뜨기 24코 (24코)`, { partInfo: (n) => parts[n] ?? null });

  it('이을 파츠가 없거나 수량이 1이어도 주의가 없다', () => {
    for (const start of ['시작: 잇기 (원)', '시작: 잇기', '시작: 원 잇기', '시작: 잇기 (왼쪽 + 오른쪽)', '시작: 잇기 (원, 사슬 2)']) expect(read(start).warnings, start).toEqual([]);
    expect(read('시작: 잇기 (원)', { 원: { last: 12, qty: 1 } }).warnings).toEqual([]);
  });

  it('«다리» 를 적으면 지금처럼 주의가 뜬다', () => {
    for (const start of ['시작: 다리 잇기 (다리)', '시작: 다리 잇기 (원)', '시작: 잇기 (왼다리 + 오른다리)']) expect(read(start).warnings, start).toHaveLength(1);
    expect(read('시작: 다리 잇기 (다리)', { 다리: { last: 12, qty: 1 } }).warnings).toHaveLength(1);
  });

  it('파츠가 있으면 1단 콧수를 맞춰 본다', () => {
    const status = (last: number) => validatePattern(read('시작: 잇기 (원)', { 원: { last, qty: 2 } }), { shape: 'oval', join: 'joined' }).rounds[0].status;
    expect(status(12)).toBe('ok');
    expect(status(10)).toBe('error');
  });

  it('글로 되돌려도 «다리» 가 붙지 않는다', () => {
    expect(serializePattern(read('시작: 잇기 (원, 사슬 2)').start, [])).toBe('시작: 잇기 (원, 사슬 2)');
    expect(serializePattern(read('시작: 다리 잇기 (다리, 사슬 3)').start, [])).toBe('시작: 다리 잇기 (다리, 사슬 3)');
  });

  it('사슬을 고리로 잇는다는 말은 조용히 넘기지 않는다', () => {
    expect(read('시작: 사슬 12코를 이어 고리 만들기').warnings).toHaveLength(1);
  });
});
