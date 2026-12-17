import { describe, expect, it } from 'vitest';
import { summarizePart, summarizeProject } from './summary';
import type { Part } from './types';

const part = (id: string, text: string, extra: Partial<Part> = {}): Part =>
  ({ id, name: id, qty: 1, shape: 'circle', join: 'joined', text, colors: {}, ...extra }) as Part;

describe('작품 카드 오류 · 주의 줄 수', () => {
  const head = part(
    '머리',
    '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (13코)\n3단: (짧은뜨기 1, 늘리기) x 6 (20코)\n4단 (5코째부터): 짧은뜨기 18코 (18코)\n5단: 짧은뜨기 18코 (18코)',
  );
  const side = part('옆면', '시작: 사슬 10코\n1단: 짧은뜨기 10코 (10코)\n2단 (3코째부터): 짧은뜨기 10코 (10코)', { shape: 'flat', flatDir: 'oneway', qty: 2 });
  const body = part('몸통', '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)');

  it('서술형 도안 상태줄과 같은 줄 단위로 오류 · 주의를 따로 센다', () => {
    expect(summarizePart(head)).toMatchObject({ errors: 2, warns: 1, hasError: true });
    expect(summarizePart(side)).toMatchObject({ errors: 0, warns: 1, hasError: false });
    expect(summarizePart(body)).toMatchObject({ errors: 0, warns: 0, hasError: false });
  });

  it('작품 전체는 파츠 줄 수를 더한다 (수량은 곱하지 않음)', () => {
    expect(summarizeProject({ parts: [head, body, side] } as never)).toMatchObject({ errors: 2, warns: 2 });
  });

  it('평면 · 둘레뜨기의 «…코째부터» 는 오류도 주의도 아니다', () => {
    const tube = part(
      '평면 둘레',
      '시작: 사슬 60코 원형코, 오른쪽에서 15코째부터\n1단: 기둥 사슬 3코, 한길긴뜨기 59코 (60코)\n2~7단: 한길긴뜨기 60코\n8단 (40코째부터): 한길긴뜨기 60코\n9~20단: 한길긴뜨기 60코\n21단: 짧은뜨기 60코',
      { shape: 'flat', flatDir: 'round' },
    );
    expect(summarizePart(tube)).toMatchObject({ errors: 0, warns: 0, hasError: false });
  });
});
