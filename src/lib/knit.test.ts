import { describe, expect, it } from 'vitest';
import { clampKnit, knitLineStates, knitState, knitSummary, readStitch, stepStitch } from './knit';
import type { LineMark } from '@/lib/crochet/lineMarks';

const round = (...rounds: number[]): LineMark => ({ kind: 'round', messages: [], rounds });
const memo: LineMark = { kind: 'memo', messages: [], rounds: [] };

describe('뜨는 중 모드', () => {
  it('저장된 진행을 단 수 안으로', () => {
    expect(clampKnit(undefined, 5)).toBe(0);
    expect(clampKnit(3, 5)).toBe(3);
    expect(clampKnit(9, 5)).toBe(5); // 모두 다 뜸
    expect(clampKnit(-2, 5)).toBe(0);
    expect(clampKnit(2, 0)).toBe(0);
  });

  it('단 상태: 앞은 다 뜬 단, 같으면 지금 단, 뒤는 남은 단', () => {
    expect(knitState(0, 0, 2)).toBe('done');
    expect(knitState(2, 2, 2)).toBe('cur');
    expect(knitState(3, 3, 2)).toBe('todo');
    // 접어 그린 범위 단 (3~5단) 안에 지금 단이 있으면 지금 단
    expect(knitState(2, 4, 3)).toBe('cur');
  });

  it('글 칸 줄: 메모 줄은 앞 단이 다 뜬 단일 때만 흐리게', () => {
    const marks = [{ kind: 'start', messages: [], rounds: [] } as LineMark, round(0), memo, round(1), memo, round(2, 3), round(4)];
    expect(knitLineStates(marks, 3)).toEqual([undefined, 'done', 'done', 'done', 'done', 'cur', 'todo']);
    expect(knitLineStates(marks, 1)).toEqual([undefined, 'done', 'done', 'cur', undefined, 'todo', 'todo']);
  });

  it('하단 바 단 글: 단 이름과 끝 콧수를 뗀다', () => {
    expect(knitSummary('3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)')).toBe('(짧은뜨기 1, 늘리기 1) x 6');
    expect(knitSummary('3~5단： 짧은뜨기 24코')).toBe('짧은뜨기 24코');
  });
});

describe('코 세기', () => {
  it('0 아래 · 콧수 위로 안 간다', () => {
    expect(stepStitch(0, -1, 18)).toBe(0);
    expect(stepStitch(17, 1, 18)).toBe(18);
    expect(stepStitch(18, 1, 18)).toBe(18);
    expect(stepStitch(5, 1, null)).toBe(6);
  });
  it('기억한 값은 같은 단일 때만', () => {
    expect(readStitch('3:7', 3)).toBe(7);
    expect(readStitch('2:7', 3)).toBe(0);
    expect(readStitch(null, 0)).toBe(0);
    expect(readStitch('깨짐', 0)).toBe(0);
  });
});
