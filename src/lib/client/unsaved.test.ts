import { describe, expect, it } from 'vitest';
import { defaultProjectData } from '@/lib/crochet/presets';
import { hasChanges } from './unsaved';

const data = defaultProjectData();
const saved = { title: '토끼', data };

describe('hasChanges', () => {
  it('보는 파츠만 바꾸면 수정 아님', () => {
    expect(hasChanges(saved, { data: { ...data, activePartId: data.parts[1].id } })).toBe(false);
  });
  it('도안 글을 바꾸면 수정', () => {
    const parts = data.parts.map((p, i) => (i === 0 ? { ...p, text: p.text + '\n8단: 짧은뜨기 18코 (18코)' } : p));
    expect(hasChanges(saved, { data: { ...data, parts } })).toBe(true);
  });
  it('고쳤다가 원래대로 돌려놓으면 수정 아님', () => {
    expect(hasChanges(saved, { title: '토끼', data: { ...data, parts: data.parts.map((p) => ({ ...p })) } })).toBe(false);
  });
  it('제목을 바꾸면 수정', () => {
    expect(hasChanges(saved, { title: '곰' })).toBe(true);
  });
  it('작품 정보를 적으면 수정 · 지워서 처음처럼 비우면 수정 아님', () => {
    expect(hasChanges(saved, { data: { ...data, info: { yarn: '밀크코튼' } } })).toBe(true);
    expect(hasChanges(saved, { data: { ...data, info: undefined } })).toBe(false);
  });
});
