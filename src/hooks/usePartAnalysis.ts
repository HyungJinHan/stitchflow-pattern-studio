'use client';

import { useDeferredValue, useMemo } from 'react';
import { compactChanges } from '@/lib/crochet/compact';
import { joinedInto, partContext } from '@/lib/crochet/join';
import { layoutPart } from '@/lib/crochet/layout';
import { parsePattern } from '@/lib/crochet/parser';
import type { Part } from '@/lib/crochet/types';
import { validatePattern } from '@/lib/crochet/validate';

/**
 * 지금 파츠의 도안을 읽어 화면에 필요한 것을 만든다:
 * 읽은 도안 · 도식 배치 · 콧수 검사 · 단별 줄 번호 · 쓴 기호 · 다리로 이어지는 파츠 · 반복 줄여 쓰기 후보.
 */
export function usePartAnalysis(part: Part | null, parts: Part[] | undefined, symbolsVersion = 0) {
  // symbolsVersion: 내 기호를 만들거나 고치면 같은 글도 다시 읽는다
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const parsed = useMemo(() => (part && parts ? parsePattern(part.text, partContext(parts, part.id)) : null), [part, parts, symbolsVersion]);
  const layout = useMemo(() => (part && parsed ? layoutPart(parsed, part) : null), [part, parsed]);
  const report = useMemo(() => (part && parsed ? validatePattern(parsed, { shape: part.shape, join: part.join, flatDir: part.flatDir }) : null), [part, parsed]);
  /** 단마다 적힌 줄 번호 — 서술형 도안 줄 옆 단 표시 */
  const roundLines = useMemo(() => parsed?.rounds.map((r) => r.line) ?? [], [parsed]);
  /** 뜨는 중에 보일 줄 — 세트 반복 단은 본뜬 단의 줄 */
  const knitTextLines = useMemo(() => parsed?.rounds.map((r) => parsed.rounds[r.set?.src ?? -1]?.line ?? r.line) ?? [], [parsed]);
  /** 이 파트 도안에서 쓴 기호 (팔레트 맨 위) */
  const usedSyms = useMemo(() => [...new Set(parsed?.rounds.flatMap((r) => r.tokens.map((t) => t.sym)) ?? [])], [parsed]);
  /** 이 파트를 다리로 이어 시작하는 파트 (다리 파트에 안내를 붙인다) */
  const joinTargets = useMemo(() => (part && parts ? joinedInto(parts, part) : []), [part, parts]);

  /** «반복 줄여 쓰기» 후보 — 입력을 따라가다 잠깐 멈췄을 때 계산 (글이 길어도 타자가 밀리지 않게) */
  const deferredText = useDeferredValue(part?.text ?? '');
  const compact = useMemo(
    () => (part && parts ? compactChanges(deferredText, partContext(parts, part.id)) : { changes: [], keptRounds: [], memo: 0 }),
    // 글 · 파츠가 바뀔 때만 (part 객체 전체가 아니라)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deferredText, part?.id, parts, symbolsVersion],
  );
  /** 후보가 지금 글 기준인가 (입력 중에는 아직 예전 글 기준) */
  const compactFresh = deferredText === (part?.text ?? '');

  return { parsed, layout, report, roundLines, knitTextLines, usedSyms, joinTargets, compact, compactFresh };
}
