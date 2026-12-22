import { describe, expect, it } from 'vitest';
import { workKey, workPath, workSlug, workYear } from './showcase';

describe('공방 작품 주소', () => {
  it('이름을 주소 글로', () => {
    expect(workSlug('곰돌이 인형 (S)')).toBe('곰돌이-인형-s');
    expect(workSlug('  여름 가방!! ')).toBe('여름-가방');
    expect(workSlug('***')).toBe('work');
  });
  it('번호 + 이름', () => {
    expect(workKey('0cbe41d9-e559-4f6f-ae62-604f04929a32')).toBe('0cbe41d9');
    expect(workPath({ id: '0cbe41d9-e559', title: '여름 가방' })).toBe('/works/0cbe41d9/여름-가방');
  });
  it('이름표의 해 — 다 뜬 날이 먼저, 없으면 마지막 저장', () => {
    expect(workYear({ finished: '2025-11-03', updatedAt: '2026-12-01T00:00:00Z' })).toBe(2025);
    expect(workYear({ finished: '', updatedAt: '2026-12-01T00:00:00Z' })).toBe(2026);
    expect(workYear({ updatedAt: '2026-12-01T00:00:00Z' })).toBe(2026);
  });
});
