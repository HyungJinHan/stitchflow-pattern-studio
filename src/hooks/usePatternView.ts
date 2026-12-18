'use client';

import { useStoredState } from './useStoredState';

export type PatternView = 'text' | 'symbol';

/** 서술형 도안 «글자 | 기호» 보기 — 이 기기에 저장 (기본 글자, 문의 #40) */
export function usePatternView() {
  return useStoredState<PatternView>('stitchflow:patternView', 'text', (raw) => (raw === 'symbol' ? 'symbol' : 'text'));
}
