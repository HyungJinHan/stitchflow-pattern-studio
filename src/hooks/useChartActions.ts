'use client';

import { useCallback } from 'react';
import type { ChartAction } from '@/components/chart/ChartCanvas';
import { addRound, cycleStitch, deleteStitch, insertStitch, replaceStitch, type EditState } from '@/lib/crochet/edit';
import { STITCHES } from '@/lib/crochet/stitches';
import type { Part } from '@/lib/crochet/types';

/** 도안 위 동작(클릭 · 끌어 놓기 · 삭제 · 새 단)을 파츠 도안 글에 반영한다 */
export function useChartActions(
  part: Part | null,
  updatePart: (id: string, patch: Partial<Part>) => void,
  show: (msg: string) => void,
  /** 실 색상을 켰을 때만 색 — 코를 누르면 칠하기, 기호를 놓으면 바꾸며 칠하기 */
  color: string | undefined,
) {
  const applyEdit = useCallback(
    (fn: (s: EditState) => EditState, msg?: string) => {
      if (!part) return;
      const next = fn({ text: part.text, colors: part.colors });
      updatePart(part.id, next);
      if (msg) show(msg);
    },
    [part, updatePart, show],
  );

  return useCallback(
    (a: ChartAction) => {
      switch (a.type) {
        case 'click':
          applyEdit((s) => cycleStitch(s, a.r, a.s));
          break;
        case 'paint': {
          // 칠하기 모드 — 기호는 그대로 두고 색만 (끌어서 · 단 전체). 되돌리기는 한 번에
          if (!part || !color) break;
          const colors = { ...part.colors };
          for (const k of a.keys) {
            if (a.erase) delete colors[k];
            else colors[k] = color;
          }
          updatePart(part.id, { colors });
          if (a.what || a.keys.length > 1) show(`${a.what ? `${a.what} ` : ''}${a.keys.length}코 ${a.erase ? '색 지움' : '칠함'}`);
          break;
        }
        case 'drop':
          applyEdit((s) => replaceStitch(s, a.r, a.s, a.sym, color), `${a.r + 1}단 ${a.s + 1}번째 → ${STITCHES[a.sym].name}`);
          break;
        case 'insert':
          applyEdit((s) => insertStitch(s, a.r, a.after, a.sym), `${a.r + 1}단에 ${STITCHES[a.sym].name} 끼워넣기`);
          break;
        case 'delete':
          applyEdit((s) => deleteStitch(s, a.r, a.s), `${a.r + 1}단 ${a.s + 1}번째 코 삭제`);
          break;
        case 'addRound':
          applyEdit((s) => addRound(s, a.sym), `새 단 추가 (${STITCHES[a.sym].name})`);
          break;
      }
    },
    [applyEdit, color, part, updatePart, show],
  );
}
