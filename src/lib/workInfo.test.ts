import { describe, expect, it } from 'vitest';
import { cleanInfo, infoPeek } from './workInfo';
import { projectDataSchema } from './schemas';

describe('작품 정보', () => {
  it('접었을 때 한 줄: 실 이름 · 바늘 · 크기', () => {
    expect(infoPeek({ yarn: '밀크코튼 · 아이보리', hook: '5호 (3.0mm)', size: '지름 10cm', memo: '메모' })).toBe('밀크코튼 · 5호 바늘 · 지름 10cm');
    expect(infoPeek({ hook: '코바늘 4mm' })).toBe('코바늘 4mm');
    expect(infoPeek({ size: '20cm' })).toBe('20cm');
    expect(infoPeek({ yarn: '밀크코튼, 아이보리' })).toBe('밀크코튼');
    expect(infoPeek({ yarn: '밀크코튼/아이보리' })).toBe('밀크코튼');
    expect(infoPeek(undefined)).toBe('');
  });
  it('빈 칸은 지우고, 모두 비면 없앤다', () => {
    expect(cleanInfo({ yarn: '  ', hook: '5호' })).toEqual({ hook: '5호' });
    expect(cleanInfo({ yarn: '' })).toBeUndefined();
  });
  it('저장할 때 작품 정보가 빠지지 않는다', () => {
    const data = { parts: [{ id: 'a', name: '몸통', shape: 'circle', join: 'joined', text: '', qty: 1, colors: {} }], activePartId: 'a', info: { yarn: '밀크코튼', yarnColor: '#f3e9d2' } };
    const r = projectDataSchema.safeParse(data);
    if (r.success) expect(r.data.info).toEqual(data.info);
    else expect.fail(JSON.stringify(r.error.issues.slice(0, 2)));
  });
});
