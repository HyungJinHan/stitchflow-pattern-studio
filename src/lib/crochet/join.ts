import { parsePattern } from './parser';
import type { ParseContext, Part } from './types';
import { stitchCount } from './validate';

/** 같은 작품의 다른 파트에서 다리 잇기에 쓸 정보를 찾는 문맥 (자기 자신은 빼고 찾는다) */
export function partContext(parts: Part[], selfId?: string): ParseContext {
  return {
    partInfo(name) {
      const key = name.replace(/\s+/g, '');
      const p = parts.find((x) => x.id !== selfId && x.name.replace(/\s+/g, '') === key);
      if (!p) return null;
      const last = parsePattern(p.text).rounds.at(-1);
      return { last: last ? stitchCount(last.tokens) : 0, qty: p.qty };
    },
  };
}

/** 이 파트를 다리로 이어 시작하는 다른 파트 이름들 (다리 파트에 «실을 끊지 않고 잇는다» 안내를 붙일 때) */
export function joinedInto(parts: Part[], self: Part): string[] {
  const key = self.name.replace(/\s+/g, '');
  return parts
    .filter((p) => p.id !== self.id)
    .filter((p) => {
      const start = parsePattern(p.text).start;
      return start.type === 'join' && !!start.join?.names.some((n) => n.replace(/\s+/g, '') === key);
    })
    .map((p) => p.name);
}
