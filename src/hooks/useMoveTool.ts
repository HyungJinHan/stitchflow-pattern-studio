'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { ChartAction, MoveTarget, MoveTool } from '@/components/chart/ChartCanvas';
import type { ChartLayout } from '@/lib/crochet/layout';
import { addMoves, clearMoves, moveKind, moveShares, rowMoves, type MoveMode } from '@/lib/crochet/moves';
import type { ParsedPattern, Part } from '@/lib/crochet/types';

/** 옆 코가 따라오는 폭 (양옆 코 수) */
export const MOVE_WIDTH = { min: 1, max: 12 };

/** 도식의 「위치 옮기기」 — 고른 범위 · 고른 코 · 원래 자리로. 바꾼 자리는 실행 취소에 한 단계씩 남는다 */
export function useMoveTool(
  part: Part | null,
  parsed: ParsedPattern | null,
  layout: ChartLayout | null,
  record: (id: string, patch: Partial<Part>, label?: string) => void,
) {
  const t = useTranslations('move');
  const [on, setOn] = useState(false);
  const [mode, setMode] = useState<MoveMode>('near');
  const [width, setWidth] = useState(3);
  const [selected, setSelected] = useState<MoveTarget | null>(null);
  // 파츠나 글이 바뀌면 고른 코가 다른 코가 된다
  useEffect(() => setSelected(null), [part?.id, part?.text, part?.shape, part?.join, on]);

  const kind = part ? moveKind(part) : '';
  const closed = !!part && part.shape !== 'flat' && part.join !== 'spiral';
  const countOf = (r: number) => parsed?.rounds[r]?.tokens.length ?? -1;
  const live = (r: number) => rowMoves(part?.moves, r, countOf(r), kind);

  const onMove = useCallback(
    (a: Extract<ChartAction, { type: 'move' }>) => {
      const count = parsed?.rounds[a.r]?.tokens.length;
      if (part && count !== undefined) record(part.id, { moves: addMoves(part.moves, a.r, count, moveKind(part), a.deltas) }, t('label'));
    },
    [part, parsed, record, t],
  );

  const round = selected ? layout?.rounds.find((rd) => rd.r === selected.r) : undefined;
  const keys = selected && round ? Object.keys(moveShares(round, selected.key, mode, width, closed)) : [];
  const row = selected ? live(selected.r) : null;
  const canResetPicked = !!row && keys.some((k) => row[k]);
  const canResetAll = !!parsed?.rounds.some((_, r) => live(r));

  return {
    on,
    setOn,
    mode,
    setMode,
    width,
    setWidth: (n: number) => setWidth(Math.max(MOVE_WIDTH.min, Math.min(MOVE_WIDTH.max, n))),
    onMove,
    canResetPicked,
    canResetAll,
    resetPicked: () => part && selected && record(part.id, { moves: clearMoves(part.moves, selected.r, keys) }, t('resetPicked')),
    resetAll: () => part && record(part.id, { moves: undefined }, t('resetAll')),
    tool: on ? ({ mode, width, closed, selected, onSelect: setSelected } satisfies MoveTool) : null,
  };
}
