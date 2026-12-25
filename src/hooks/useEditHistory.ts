'use client';

import { useCallback, useRef, useState } from 'react';
import type { Part } from '@/lib/crochet/types';
import { useTranslations } from 'next-intl';
import { patternTextFocused, requestPatternCaret } from '@/lib/client/patternInsert';
import { canMerge, diffText, lineOfPos, type TypingGroup } from '@/lib/client/textHistory';

type Patch = Partial<Part>;
interface Step {
  id: string;
  before: Patch;
  after: Patch;
  /** 알림에 보일 이름 (예: «+ 다음 단») — 없으면 파츠 이름만 */
  label?: string;
  /** 글 변경이면 되돌린 뒤 · 다시 한 뒤 커서 자리 */
  caret?: { before: number; after: number };
  /** 이어서 바꾼 것을 묶는 이름과 마지막으로 바꾼 때 */
  merge?: { key: string; at: number };
}

/** 같은 이름으로 이만큼(ms) 안에 이어 바꾸면 한 단계로 묶는다 (도식 글자 치기 · 색 끌어 고르기) */
const MERGE_MS = 1000;

/** 한 단계 되돌리기에 남길 최대 단계 */
const LIMIT = 100;

/** patch 의 키만 part 에서 뽑는다 (되돌릴 때 그대로 다시 넣는다) */
function pick(part: Part, patch: Patch): Patch {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(patch)) out[k] = (part as unknown as Record<string, unknown>)[k];
  return out as Patch;
}

/** part 의 지금 값이 patch 와 같은가 — 기록 밖에서 바뀌었으면(파츠 삭제 등) 다르다 */
function same(part: Part, patch: Patch): boolean {
  return JSON.stringify(pick(part, patch)) === JSON.stringify(patch);
}

/** 글 변경을 기록할 때 함께 넘기는 것 */
export interface TextMeta {
  /** 버튼으로 넣은 글의 이름 — 있으면 손으로 친 글과 묶지 않고 따로 한 단계 */
  label?: string;
  /** 바꾼 뒤 커서 자리 (없으면 바뀐 글 끝) */
  caret?: number;
}

/**
 * 작품 하나의 실행 취소 · 다시 실행 — 글과 도식 변경을 한 기록에 시간 순서대로 남긴다.
 *  - 도식: 기호 바꾸기 · 끼워넣기 · 지우기 · 새 단 · 위치 옮기기 · 글자 넣기 · 반복 줄여 쓰기 · 시작 카드
 *  - 글: 손으로 친 글자는 같은 줄에서 1초 안에 이어 친 만큼 묶고, 버튼으로 넣은 글은 한 번에 한 단계
 * 커서가 어디 있든 Ctrl(⌘)+Z 가 마지막 변경부터 되돌린다. 기록 밖에서 바뀌어 맞지 않으면 기록을 비운다.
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
  /** 지금 묶고 있는 손 입력 — undoRef 의 마지막 단계 */
  const groupRef = useRef<TypingGroup | null>(null);
  // 버튼 상태를 다시 그리기 위한 값
  const [, setTick] = useState(0);
  const bump = () => setTick((t) => t + 1);
  const partsRef = useRef(parts);
  partsRef.current = parts;

  const push = (step: Step) => {
    undoRef.current = [...undoRef.current, step].slice(-LIMIT);
    redoRef.current = [];
    bump();
  };

  /** 기록하면서 바꾸기 — useChartActions 등에 updatePart 대신 넘긴다 */
  const record = useCallback(
    (id: string, patch: Patch, label?: string, merge?: string) => {
      const part = partsRef.current?.find((p) => p.id === id);
      groupRef.current = null;
      const last = undoRef.current.at(-1);
      const now = Date.now();
      if (merge && last?.id === id && last.merge?.key === merge && now - last.merge.at < MERGE_MS) {
        last.after = patch;
        last.merge.at = now;
        redoRef.current = [];
      } else if (part) push({ id, before: pick(part, patch), after: patch, label, ...(merge ? { merge: { key: merge, at: now } } : {}) });
      updatePart(id, patch);
    },
    [updatePart],
  );

  /** 서술형 도안 글 바꾸기 — 손 입력은 묶고, 버튼으로 넣은 글(meta.label)은 따로 */
  const recordText = useCallback(
    (id: string, next: string, meta: TextMeta = {}) => {
      const part = partsRef.current?.find((p) => p.id === id);
      if (!part || part.text === next) return;
      const prev = part.text;
      const change = diffText(prev, next);
      const line = lineOfPos(prev, change.start);
      const caret = meta.caret ?? change.start + change.inserted.length;
      const now = Date.now();
      const last = undoRef.current.at(-1);
      if (!meta.label && last?.caret && canMerge(groupRef.current, id, change, line, now)) {
        // 앞 단계에 이어 붙인다 (되돌리면 묶음 처음으로)
        last.after = { text: next };
        last.caret = { before: last.caret.before, after: caret };
        groupRef.current = { ...groupRef.current!, at: now };
        redoRef.current = [];
      } else {
        push({ id, before: { text: prev }, after: { text: next }, label: meta.label, caret: { before: change.start, after: caret } });
        groupRef.current = meta.label ? null : { partId: id, at: now, line, closed: change.inserted.includes('\n') || change.removed.includes('\n') };
      }
      updatePart(id, { text: next });
    },
    [updatePart],
  );

  const move = useCallback(
    (from: 'undo' | 'redo') => {
      groupRef.current = null;
      const src = from === 'undo' ? undoRef : redoRef;
      const dst = from === 'undo' ? redoRef : undoRef;
      const step = src.current.at(-1);
      const typing = patternTextFocused();
      if (!step) {
        if (!typing) show(from === 'undo' ? t('nothingUndo') : t('nothingRedo'));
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
      if (step.caret) requestPatternCaret(from === 'undo' ? step.caret.before : step.caret.after, typing);
      // 입력란에서 되돌리면 바뀐 글이 바로 보이니 알림은 생략
      if (typing && step.caret) return;
      const what = step.label ?? (step.caret ? t('typingLabel') : null);
      if (what) show(t(from === 'undo' ? 'undoneWhat' : 'redoneWhat', { what, name: part.name }));
      else show(from === 'undo' ? t('undone', { name: part.name }) : t('redone', { name: part.name }));
    },
    [updatePart, show, select, t],
  );

  const clear = useCallback(() => {
    undoRef.current = [];
    redoRef.current = [];
    groupRef.current = null;
    bump();
  }, []);

  return {
    record,
    recordText,
    undo: useCallback(() => move('undo'), [move]),
    redo: useCallback(() => move('redo'), [move]),
    clear,
    canUndo: undoRef.current.length > 0,
    canRedo: redoRef.current.length > 0,
  };
}
