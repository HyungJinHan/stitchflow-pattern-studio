'use client';

import { useCallback } from 'react';
import type { ChartAction } from '@/components/chart/ChartCanvas';
import { addRound, cycleStitch, deleteStitch, insertStitch, replaceStitch, type EditState } from '@/lib/crochet/edit';
import { STITCHES } from '@/lib/crochet/stitches';
import { setRowFrom, setRowMove } from '@/lib/crochet/startFrom';
import type { Part } from '@/lib/crochet/types';
import { useTranslations } from 'next-intl';

/** 도안 위 동작(클릭 · 끌어 놓기 · 삭제 · 새 단)을 파츠 도안 글에 반영한다 */
export function useChartActions(
  part: Part | null,
  /** false 를 돌려주면 받지 않은 것 — 그때는 알림을 띄우지 않는다 (체험 한도) */
  updatePart: (id: string, patch: Partial<Part>, label?: string) => void | boolean,
  show: (msg: string) => void,
) {
  const t = useTranslations('studio');
  const applyEdit = useCallback(
    (fn: (s: EditState) => EditState, msg?: string) => {
      if (!part) return;
      const next = fn({ text: part.text, colors: part.colors });
      if (updatePart(part.id, next) === false) return;
      if (msg) show(msg);
    },
    [part, updatePart, show],
  );

  return useCallback(
    (a: ChartAction) => {
      switch (a.type) {
        case 'click':
          applyEdit((s) => cycleStitch(s, a.r, a.s, undefined, a.range));
          break;
        case 'drop':
          applyEdit((s) => replaceStitch(s, a.r, a.s, a.sym, undefined, a.range), t('editDrop', { r: a.r + 1, s: a.s + 1, name: STITCHES[a.sym].name }));
          break;
        case 'insert':
          applyEdit((s) => insertStitch(s, a.r, a.after, a.sym, a.range), t('editInsert', { r: a.r + 1, name: STITCHES[a.sym].name }));
          break;
        case 'delete':
          applyEdit((s) => deleteStitch(s, a.r, a.s, a.range), t('editDelete', { r: a.r + 1, s: a.s + 1 }));
          break;
        case 'seam':
          applyEdit(
            (s) => ({ ...s, text: setRowFrom(s.text, a.line, a.from) }),
            a.from == null ? t('editSeamReset', { n: a.number }) : t('editSeam', { n: a.number, k: a.from }),
          );
          break;
        case 'seamMove':
          applyEdit(
            (s) => ({ ...s, text: setRowMove(s.text, a.line, a.by || null) }),
            a.by ? t('editSeamMove', { n: a.number, k: a.by }) : t('editSeamMoveOff', { n: a.number }),
          );
          break;
        case 'unfold':
          if (part) {
            updatePart(part.id, { aroundView: 'full' }, t('unfoldLabel'));
            show(t('unfolded'));
          }
          break;
        case 'unfoldSet':
          if (part) {
            updatePart(part.id, { setView: 'full' }, t('unfoldLabel'));
            show(t('unfoldedSet'));
          }
          break;
        case 'addRound':
          applyEdit((s) => addRound(s, a.sym), t('editAddRound', { name: STITCHES[a.sym].name }));
          break;
      }
    },
    [applyEdit, part, updatePart, show, t],
  );
}
