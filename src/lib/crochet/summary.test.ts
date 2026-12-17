import { describe, expect, it } from 'vitest';
import { newPart } from './presets';
import { partContext } from './join';
import { parsePattern } from './parser';
import { previewContext, summarizeProject, toProjectSummary } from './summary';

describe('summarizeProject', () => {
  it('파츠별 단 수 · 마지막 콧수와 수량을 곱한 조각 수를 센다', () => {
    const head = { ...newPart('머리', 'circle'), text: '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)' };
    const arm = { ...newPart('팔', 'circle'), qty: 2, text: '시작: 매직링\n1단: 짧은뜨기 6코 (6코)' };
    const d = summarizeProject({ parts: [head, arm], activePartId: head.id });
    expect(d.kinds).toBe(2);
    expect(d.pieces).toBe(3);
    expect(d.parts[0]).toMatchObject({ name: '머리', rounds: 2, lastStitches: 12, totalStitches: 18, hasError: false });
    expect(d.parts[1]).toMatchObject({ name: '팔', qty: 2, rounds: 1, lastStitches: 6 });
    expect(d.totalStitches).toBe(18 + 6 * 2);
    expect(d.hasError).toBe(false);
  });

  it('기대 콧수가 틀린 단이 있으면 hasError', () => {
    const p = { ...newPart('몸통', 'circle'), text: '시작: 매직링\n1단: 짧은뜨기 6코 (7코)' };
    const d = summarizeProject({ parts: [p], activePartId: p.id });
    expect(d.parts[0].hasError).toBe(true);
    expect(d.hasError).toBe(true);
  });

  it('목록 요약에는 첫 파츠를 미리보기로 담는다', () => {
    const p = newPart('머리', 'circle');
    const s = toProjectSummary({ id: 'x', title: '곰', data: { parts: [p], activePartId: p.id }, photoUrl: null, updatedAt: '2026-01-01' });
    expect(s.preview).toEqual({ shape: p.shape, join: p.join, text: p.text, colors: p.colors });
    expect(s.digest.kinds).toBe(1);
  });

  it('첫 파츠가 다리 잇기로 시작하면 다리 정보를 실어 카드에서도 같은 도식을 그린다', () => {
    const body = { ...newPart('몸통', 'circle'), text: '시작: 다리 잇기 (다리, 사슬 3)\n1단: 짧은뜨기 42코 (42코)' };
    const leg = { ...newPart('다리', 'circle'), qty: 2, text: '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)' };
    const s = toProjectSummary({ id: 'x', title: '곰', data: { parts: [body, leg], activePartId: body.id }, photoUrl: null, updatedAt: '2026-01-01' });
    expect(s.preview?.joinInfo).toEqual({ 다리: { last: 18, qty: 2 } });
    const onCard = parsePattern(s.preview!.text, previewContext(s.preview!));
    const inStudio = parsePattern(body.text, partContext([body, leg], body.id));
    expect(onCard.start).toEqual(inStudio.start);
    expect(onCard.warnings).toEqual(inStudio.warnings);
  });
});
