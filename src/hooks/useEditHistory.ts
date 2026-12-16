'use client';

import { useCallback, useRef, useState } from 'react';
import type { Part } from '@/lib/crochet/types';
import { useTranslations } from 'next-intl';

type Patch = Partial<Part>;
interface Step {
  id: string;
  before: Patch;
  after: Patch;
}

/** 한 단계 되돌리기에 남길 최대 단계 */
const LIMIT = 100;

/** patch 의 키만 part 에서 뽑는다 (되돌릴 때 그대로 다시 넣는다) */
function pick(part: Part, patch: Patch): Patch {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(patch)) out[k] = (part as unknown as Record<string, unknown>)[k];
  return out as Patch;
}

/** part 의 지금 값이 patch 와 같은가 — 그사이 글을 손으로 고쳤으면 다르다 */
function same(part: Part, patch: Patch): boolean {
  return JSON.stringify(pick(part, patch)) === JSON.stringify(patch);
}

/**
 * 도식에서 한 변경(칠하기 · 기호 바꾸기 · 끼워넣기 · 지우기 · 새 단 · 색 지우기)의 실행 취소 · 다시 실행.
 * 서술형 도안 글칸의 글자 되돌리기는 브라우저가 맡고, 여기서는 다루지 않는다.
 * 그사이 글을 손으로 고쳐 기록과 달라지면 그 단계는 되돌리지 않고 기록을 비운다 (고친 글을 덮어쓰지 않게).
 */
export function useEditHistory(
  parts: Part[] | undefined,
  updatePart: (id: string, patch: Patch) => void,
  show: (msg: string) => void,
  /** 되돌리는 변경이 다른 파츠 것이면 그 파츠를 연다 (안 보이는 곳이 바뀌지 않게) */
  select: (id: string) => void,
) {
  const t = useTranslations('studio');
  const undoRef = useRef<Step[]>([]);
  const redoRef = useRef<Step[]>([]);
  // 버튼 상태를 다시 그리기 위한 값
  const [, setTick] = useState(0);
  const bump = () => setTick((t) => t + 1);
  const partsRef = useRef(parts);
  partsRef.current = parts;

  /** 기록하면서 바꾸기 — useChartActions 등에 updatePart 대신 넘긴다 */
  const record = useCallback(
    (id: string, patch: Patch) => {
      const part = partsRef.current?.find((p) => p.id === id);
      if (part) {
        undoRef.current = [...undoRef.current, { id, before: pick(part, patch), after: patch }].slice(-LIMIT);
        redoRef.current = [];
        bump();
      }
      updatePart(id, patch);
    },
    [updatePart],
  );

  const move = useCallback(
    (from: 'undo' | 'redo') => {
      const src = from === 'undo' ? undoRef : redoRef;
      const dst = from === 'undo' ? redoRef : undoRef;
      const step = src.current.at(-1);
      if (!step) {
        show(from === 'undo' ? t('nothingUndo') : t('nothingRedo'));
        return;
      }
      const part = partsRef.current?.find((p) => p.id === step.id);
      const expected = from === 'undo' ? step.after : step.before;
      if (!part || !same(part, expected)) {
        undoRef.current = [];
        redoRef.current = [];
        bump();
        show(t('historyBroken'));
        return;
      }
      src.current = src.current.slice(0, -1);
      dst.current = [...dst.current, step];
      bump();
      select(step.id);
      updatePart(step.id, from === 'undo' ? step.before : step.after);
      show(from === 'undo' ? t('undone', { name: part.name }) : t('redone', { name: part.name }));
    },
    [updatePart, show, select, t],
  );

  const clear = useCallback(() => {
    undoRef.current = [];
    redoRef.current = [];
    bump();
  }, []);

  return {
    record,
    undo: useCallback(() => move('undo'), [move]),
    redo: useCallback(() => move('redo'), [move]),
    clear,
    canUndo: undoRef.current.length > 0,
    canRedo: redoRef.current.length > 0,
  };
}
