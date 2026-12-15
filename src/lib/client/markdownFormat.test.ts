import { describe, expect, it } from 'vitest';
import { applyEdit, formatEdit, type FormatKind } from './markdownFormat';

const run = (text: string, s: number, e: number, k: FormatKind) => {
  const ed = formatEdit(text, s, e, k);
  const out = applyEdit(text, ed);
  return { out, sel: out.slice(ed.selStart, ed.selEnd) };
};

describe('formatEdit — 문의 글 편집 도구', () => {
  it('굵게: 선택을 감싸고, 다시 누르면 벗긴다', () => {
    const a = run('짧은뜨기 6', 0, 4, 'bold');
    expect(a).toEqual({ out: '**짧은뜨기** 6', sel: '짧은뜨기' });
    const ed = formatEdit(a.out, 2, 6, 'bold');
    expect(applyEdit(a.out, ed)).toBe('짧은뜨기 6');
  });
  it('선택이 없으면 자리 글을 넣고 선택한다', () => {
    expect(run('', 0, 0, 'italic')).toEqual({ out: '_기울임_', sel: '기울임' });
  });
  it('링크: [글](https://) 로 만들고 주소 자리를 선택한다', () => {
    expect(run('도안 보기', 0, 5, 'link')).toEqual({ out: '[도안 보기](https://)', sel: 'https://' });
  });
  it('코드: 한 줄은 `…`, 여러 줄은 코드 블록', () => {
    expect(run('1단: X 6', 0, 7, 'code').out).toBe('`1단: X 6`');
    expect(run('1단\n2단', 0, 5, 'code').out).toBe('```\n1단\n2단\n```\n');
  });
  it('목록: 선택한 줄마다 붙이고, 모두 붙어 있으면 뗀다', () => {
    const a = run('구슬\n팝콘', 0, 5, 'ul');
    expect(a.out).toBe('- 구슬\n- 팝콘');
    expect(run(a.out, 0, a.out.length, 'ul').out).toBe('구슬\n팝콘');
  });
  it('번호 목록은 1. 2. 순서로', () => {
    expect(run('가\n나\n다', 0, 5, 'ol').out).toBe('1. 가\n2. 나\n3. 다');
  });
  it('할 일 목록 · 인용 · 제목은 커서가 있는 줄에', () => {
    expect(run('앞\n확인할 것\n뒤', 3, 3, 'task').out).toBe('앞\n- [ ] 확인할 것\n뒤');
    expect(run('말', 1, 1, 'quote').out).toBe('> 말');
    expect(run('제목', 0, 0, 'heading').out).toBe('### 제목');
  });
  it('할 일 목록 줄에 일반 목록을 누르면 할 일 표시 위에 붙지 않고 새로 붙인다', () => {
    expect(run('- [ ] 일', 0, 0, 'ul').out).toBe('- - [ ] 일');
  });
});
