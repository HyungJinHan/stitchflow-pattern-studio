'use client';

import { useCallback, useEffect, useState } from 'react';
import { readStored, writeStored } from '@/lib/client/storage';

const KEY = 'stitchflow:patternView';

export type PatternView = 'text' | 'symbol';

/** 서술형 도안 «글자 | 기호» 보기 — 이 기기에 저장 (기본 글자, 문의 #40) */
export function usePatternView() {
  const [view, setView] = useState<PatternView>('text');

  useEffect(() => {
    if (readStored(KEY) === 'symbol') setView('symbol');
  }, []);

  const set = useCallback((next: PatternView) => {
    setView(next);
    writeStored(KEY, next);
  }, []);

  return [view, set] as const;
}
