import { partContext } from '@/lib/crochet/join';
import { parsePattern } from '@/lib/crochet/parser';
import type { Part, StitchId } from '@/lib/crochet/types';

/** 소개 페이지 체험(미니 편집기)의 한도 — 도안을 다 그려 가져가지 못하게 작게 */
export const TRY_MAX_ROUNDS = 15;
// 도식에서 기호를 넣으면 «(짧은뜨기 1, 늘리기 1) x 6» 이 코마다 풀려 글이 길어진다 — 머리(263자)도 몇 번은 고칠 수 있게
export const TRY_MAX_CHARS = 600;
/** 체험에서 쓰는 기초 기호 7개 (팔레트 순서) */
export const TRY_STITCHES: readonly StitchId[] = ['sc', 'hdc', 'dc', 'ch', 'sl', 'inc', 'dec'];

export type TryLimit = 'chars' | 'rounds' | 'syms';

/** 이 글로 바꿔도 되는가 — 넘는 한도를 돌려준다 (없으면 null) */
export function tryLimit(text: string, parts: Part[], partId: string): TryLimit | null {
  if (text.length > TRY_MAX_CHARS) return 'chars';
  const next = parts.map((p) => (p.id === partId ? { ...p, text } : p));
  const parsed = parsePattern(text, partContext(next, partId));
  // «1~100단» 처럼 한 줄로 늘려도, «50단» 처럼 번호만 키워도 넘친다
  // 뜨기를 아직 못 읽은 줄도 «16단» · «1~20단» · «16:» 처럼 줄 앞에 적힌 번호로 센다 (글자를 하나씩 쳐서 빠져나가지 못하게)
  const written = [...text.matchAll(/^\s*(\d+)(?:\s*[~-]\s*(\d+))?/gm)].map((m) => Number(m[2] ?? m[1]));
  const rounds = Math.max(parsed.rounds.length, ...parsed.rounds.map((r) => r.number), ...written, 0);
  if (rounds > TRY_MAX_ROUNDS) return 'rounds';
  if (parsed.rounds.some((r) => r.tokens.some((tk) => !TRY_STITCHES.includes(tk.sym)))) return 'syms';
  return null;
}
