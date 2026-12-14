import { describe, expect, it } from 'vitest';
import { newPart } from './presets';
import { summarizeProject, toProjectSummary } from './summary';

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
});
