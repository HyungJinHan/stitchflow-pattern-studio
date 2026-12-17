'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import type { ChartLayout } from '@/lib/crochet/layout';

/**
 * 도식 배율. 휴대폰처럼 좁은 화면에서는 파츠를 열거나 모양을 바꾸면 도식이 화면 너비에 맞게 배율을 고른다
 * (그 뒤 ± 는 그대로). 도식이 가려져 있으면(너비 0) 다시 보일 때(retry 가 바뀔 때) 맞춘다.
 */
export function useFitZoom(stageRef: RefObject<HTMLDivElement | null>, layout: ChartLayout | null, fitKey: string, retry: unknown) {
  const [zoom, setZoom] = useState(1.4);
  const fitDone = useRef('');
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !layout || fitDone.current === fitKey || el.clientWidth === 0) return;
    fitDone.current = fitKey;
    if (el.clientWidth >= 640) return;
    const fit = Math.floor(((el.clientWidth - 48) / layout.viewBox[2]) * 10) / 10;
    setZoom(Math.min(1.4, Math.max(0.5, fit)));
    // 파츠 · 모양이 바뀔 때, 가려진 도식을 처음 열 때만 맞춘다
  }, [fitKey, retry]);
  return [zoom, setZoom] as const;
}
