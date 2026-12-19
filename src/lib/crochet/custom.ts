import { ALL_SYMS, STITCHES, STITCH_GROUPS, builtinAliasOf, registerCustomEntries, type StitchInfo } from './stitches';
import { parsePattern } from './parser';
import { partContext } from './join';
import type { BuiltinId, CustomId, CustomPart, CustomSymbol, ProjectData, StitchId } from './types';

// 내 기호 (조합 기호) — 형진님이 앱 기호를 붙이거나 글자로 만든 기호 (목업 16)
//  · 내 기호 목록은 DB(custom_symbols)에 두고 모든 작품에서 쓴다
//  · 작품에 쓴 내 기호는 작품 데이터(symbols)에도 복사해 두어, 목록에서 지워도 도식이 깨지지 않는다

export const CUSTOM_NAME_MAX = 30;
export const CUSTOM_SHORT_MAX = 12;
export const CUSTOM_LETTER_MAX = 2;
export const CUSTOM_DESC_MAX = 80;
export const CUSTOM_PARTS_MAX = 8;
/** 기본 분류 (내 기호) */
export const MINE_GROUP = '';
/** 직접 만든 분류 «cat:인형 얼굴» */
export const CAT_PREFIX = 'cat:';

export function isCustom(sym: string): sym is CustomId {
  return sym.startsWith('u_');
}

export function newCustomId(): CustomId {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().replace(/-/g, '').slice(0, 12) : Math.random().toString(36).slice(2, 14);
  return `u_${rand}`;
}

/** 직접 만든 분류 이름 (아니면 null) */
export function categoryName(group: string): string | null {
  return group.startsWith(CAT_PREFIX) ? group.slice(CAT_PREFIX.length) : null;
}

/** 앱 분류 id 인지 */
export function isBuiltinGroup(group: string): boolean {
  return STITCH_GROUPS.some((g) => g.id === group);
}

function infoOf(s: CustomSymbol): StitchInfo {
  return {
    name: s.kind === 'letter' && s.desc ? `${s.name} · ${s.desc}` : s.name,
    short: s.short,
    label: s.kind === 'letter' ? `(${s.letter ?? '?'})` : s.short,
    consume: s.consume,
    produce: s.produce,
    height: s.height,
    counted: s.produce > 0,
  };
}

let library: CustomSymbol[] = [];
const copies = new Map<CustomId, CustomSymbol>();

function rebuild(): void {
  const seen = new Set<CustomId>();
  const list: CustomSymbol[] = [];
  for (const s of [...library, ...copies.values()]) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    list.push(s);
  }
  registerCustomEntries(list.map((s) => ({ id: s.id, info: infoOf(s), names: [s.short, s.name] })));
}

/** 내 기호 목록을 등록한다 (목록이 이름을 먼저 차지한다) */
export function setCustomLibrary(list: CustomSymbol[]): void {
  library = list;
  rebuild();
}

/** 작품에 복사해 둔 내 기호를 등록한다 (목록에 같은 id 가 있으면 목록 쪽을 쓴다) */
export function addCustomCopies(list: CustomSymbol[] | undefined): void {
  if (!list?.length) return;
  let changed = false;
  for (const s of list) {
    if (!copies.has(s.id) || JSON.stringify(copies.get(s.id)) !== JSON.stringify(s)) {
      copies.set(s.id, s);
      changed = true;
    }
  }
  if (changed) rebuild();
}

/** 그릴 때 쓰는 내 기호 (목록 → 작품 복사본 순) */
export function customOf(id: CustomId): CustomSymbol | null {
  return library.find((s) => s.id === id) ?? copies.get(id) ?? null;
}

/** 작품 도안에 쓴 내 기호 — 저장할 때 작품 데이터에 복사해 둔다 */
export function usedCustomSymbols(data: ProjectData): CustomSymbol[] {
  const ids = new Set<CustomId>();
  for (const part of data.parts) {
    const parsed = parsePattern(part.text, partContext(data.parts, part.id));
    for (const r of parsed.rounds) for (const t of r.tokens) if (isCustom(t.sym)) ids.add(t.sym);
  }
  return [...ids].flatMap((id) => {
    const s = customOf(id);
    return s ? [s] : [];
  });
}

/** 이름이 앱 기호나 다른 내 기호와 겹치는지 — 겹치면 그 기호 이름 */
export function nameConflict(word: string, self: CustomId | null, others: CustomSymbol[]): string | null {
  const w = word.replace(/\s+/g, '').toLowerCase();
  if (!w) return null;
  const b = builtinAliasOf(w);
  if (b) return STITCHES[b].name;
  // 기호 목록에 보이는 앱 기호의 짧은 이름도 피한다 («한길» → 한길긴뜨기)
  const sh = ALL_SYMS.find((x) => [STITCHES[x].short, STITCHES[x].name].some((n) => n.replace(/\s+/g, '').toLowerCase() === w));
  if (sh) return STITCHES[sh].name;
  for (const s of others) {
    if (s.id === self) continue;
    if ([s.short, s.name].some((n) => n.replace(/\s+/g, '').toLowerCase() === w)) return s.name;
  }
  return null;
}

/** 붙이는 방법 — 조각의 처음 자리를 정한다 */
export type Arrange = 'side' | 'overlap' | 'stack';

/** 조각 하나의 대략 너비 · 높이 (기호 칸 30 기준) */
export function sizeOf(p: Pick<CustomPart, 'sym' | 'n' | 'scale'>): { w: number; h: number } {
  const k = p.scale || 1;
  if (p.sym === 'ch') return { w: 7 * k, h: 6.5 * Math.max(1, p.n ?? 1) * k };
  if (p.sym === 'sl' || p.sym === 'sk') return { w: 6 * k, h: 8 * k };
  const wide = STITCHES[p.sym].consume > 1 || STITCHES[p.sym].produce > 1;
  return { w: (wide ? 14 : 10) * k, h: 18 * k };
}

/** 조각들을 붙이는 방법대로 놓는다 (크기 · 기울기 · 뒤집기는 그대로) */
export function arrangeParts(parts: CustomPart[], how: Arrange): CustomPart[] {
  if (how === 'overlap') return parts.map((p) => ({ ...p, x: 0, y: 0 }));
  const sizes = parts.map((p) => sizeOf(p));
  const gap = 0.5;
  if (how === 'side') {
    const total = sizes.reduce((a, s) => a + s.w, 0) + gap * (parts.length - 1);
    let x = -total / 2;
    return parts.map((p, i) => {
      const cx = x + sizes[i].w / 2;
      x += sizes[i].w + gap;
      return { ...p, x: snap(cx), y: 0 };
    });
  }
  const total = sizes.reduce((a, s) => a + s.h, 0) + gap * (parts.length - 1);
  let y = total / 2;
  return parts.map((p, i) => {
    const cy = y - sizes[i].h / 2;
    y -= sizes[i].h + gap;
    return { ...p, x: 0, y: snap(cy) };
  });
}

/** 격자 반 칸(0.5)에 맞춘다 */
/** 기울인 조각이 실제로 차지하는 상자 (맞춤 · 안내선용) */
export function boundsOf(p: Pick<CustomPart, 'sym' | 'n' | 'scale' | 'rot'>): { w: number; h: number } {
  const { w, h } = sizeOf(p);
  const r = ((p.rot || 0) * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const sn = Math.abs(Math.sin(r));
  return { w: w * c + h * sn, h: w * sn + h * c };
}

/** 바닥선: 보통 기호(18)를 가운데에 두었을 때 아래 끝 (목업 18) */
export const BASELINE = 9;

/** 조각 맞춤 (목업 18): 좌우 가운데 · 위아래 가운데 · 바닥 */
export function alignPart(p: CustomPart, how: 'x' | 'y' | 'base'): CustomPart {
  if (how === 'x') return { ...p, x: 0 };
  if (how === 'y') return { ...p, y: 0 };
  return { ...p, y: quarter(BASELINE - boundsOf(p).h / 2) };
}

/** 조각끼리 간격은 그대로 두고 묶음 전체를 좌우 가운데로 */
export function centerParts(parts: CustomPart[]): CustomPart[] {
  if (!parts.length) return parts;
  const min = Math.min(...parts.map((p) => p.x - boundsOf(p).w / 2));
  const max = Math.max(...parts.map((p) => p.x + boundsOf(p).w / 2));
  const dx = quarter(-(min + max) / 2);
  return dx ? parts.map((p) => ({ ...p, x: quarter(p.x + dx) })) : parts;
}

/** 끌 때 가운데 · 바닥에 가까우면 붙인다. 붙은 안내선을 같이 돌려준다 */
export function snapGuides(p: CustomPart, x: number, y: number, near = 1): { x: number; y: number; gx: boolean; gy: boolean } {
  const half = boundsOf(p).h / 2;
  const gx = Math.abs(x) <= near;
  const gy = Math.abs(y + half - BASELINE) <= near;
  return { x: gx ? 0 : x, y: gy ? quarter(BASELINE - half) : y, gx, gy };
}

function quarter(v: number): number {
  return Math.round(v * 4) / 4;
}

export function snap(v: number): number {
  return Math.round(v * 2) / 2;
}

export function newPart(sym: BuiltinId): CustomPart {
  return { sym, ...(sym === 'ch' ? { n: 3 } : {}), x: 0, y: 0, scale: 1, rot: 0 };
}

/** 빈 내 기호 (만들기 창 처음) */
export function blankCustom(): CustomSymbol {
  return { id: newCustomId(), name: '', short: '', kind: 'parts', parts: [], consume: 1, produce: 1, height: 3, group: MINE_GROUP };
}

export function isStitchId(v: string): v is StitchId {
  return v in STITCHES;
}
