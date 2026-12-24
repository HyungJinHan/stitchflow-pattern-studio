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
    ...(s.standing ? { standing: true } : {}),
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
/** 조각 그림의 실제 테두리 (변환 전, 조각 자신의 좌표). 창에서는 그려진 모양을 재서 넘긴다 */
export interface LocalBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type BoxOf = (p: CustomPart) => LocalBox;

/** 기호 선 굵기의 절반 — 둥근 끝이 이만큼 더 나온다 (StitchGlyph SW 1.7) */
export const STROKE_HALF = 0.85;

/** 재지 못했을 때의 어림 (가운데 기준, 선 굵기 포함) */
export const roughBox: BoxOf = (p) => {
  const { w, h } = sizeOf({ ...p, scale: 1 });
  return { x: -w / 2 - STROKE_HALF, y: -h / 2 - STROKE_HALF, w: w + STROKE_HALF * 2, h: h + STROKE_HALF * 2 };
};

/** 크기 · 뒤집기 · 기울기 · 자리를 모두 넣은 실제 차지 범위 */
export function extentOf(p: CustomPart, boxOf: BoxOf = roughBox): { minX: number; maxX: number; minY: number; maxY: number } {
  const b = boxOf(p);
  const sx = (p.scale || 1) * (p.flip ? -1 : 1);
  const sy = p.scale || 1;
  const r = ((p.rot || 0) * Math.PI) / 180;
  const c = Math.cos(r);
  const sn = Math.sin(r);
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [u, v] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) {
    const px = u * sx;
    const py = v * sy;
    xs.push(p.x + px * c - py * sn);
    ys.push(p.y + px * sn + py * c);
  }
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/** 바닥선: 보통 기호(18)를 가운데에 두었을 때 눈에 보이는 아래 끝 (선 끝 둥근 부분까지, 목업 18) */
export const BASELINE = 9 + STROKE_HALF;

/** 조각 맞춤 (목업 18): 좌우 가운데 · 위아래 가운데 · 바닥 — 그려진 모양 기준 */
export function alignPart(p: CustomPart, how: 'x' | 'y' | 'base', boxOf: BoxOf = roughBox, base = BASELINE): CustomPart {
  const e = extentOf(p, boxOf);
  if (how === 'x') return { ...p, x: quarter(p.x - (e.minX + e.maxX) / 2) };
  if (how === 'y') return { ...p, y: quarter(p.y - (e.minY + e.maxY) / 2) };
  return { ...p, y: quarter(p.y + base - e.maxY) };
}

/** 조각끼리 간격은 그대로 두고 묶음 전체를 좌우 가운데로 */
export function centerParts(parts: CustomPart[], boxOf: BoxOf = roughBox): CustomPart[] {
  if (!parts.length) return parts;
  const es = parts.map((p) => extentOf(p, boxOf));
  const dx = quarter(-(Math.min(...es.map((e) => e.minX)) + Math.max(...es.map((e) => e.maxX))) / 2);
  return dx ? parts.map((p) => ({ ...p, x: quarter(p.x + dx) })) : parts;
}

/** 끌 때 가운데 · 바닥에 가까우면 붙인다. 붙은 안내선을 같이 돌려준다 */
export function snapGuides(p: CustomPart, x: number, y: number, boxOf: BoxOf = roughBox, near = 1, base = BASELINE): { x: number; y: number; gx: boolean; gy: boolean } {
  const e = extentOf({ ...p, x, y }, boxOf);
  const cx = (e.minX + e.maxX) / 2;
  const gx = Math.abs(cx) <= near;
  const gy = Math.abs(e.maxY - base) <= near;
  return { x: gx ? quarter(x - cx) : x, y: gy ? quarter(y + base - e.maxY) : y, gx, gy };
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

/** 조각 그림이 지나는 점들 (변환 전, 조각 자신의 좌표) — 창에서 그려진 선을 따라 잰다 */
export type InkOf = (p: CustomPart) => { x: number; y: number }[];

/** 점으로 잰 실제 차지 범위 — 기울인 조각도 보이는 만큼만 (extentOf 는 네모 모서리로 재서 넉넉하다) */
function inkExtent(p: CustomPart, inkOf: InkOf, half: number) {
  const r = ((p.rot || 0) * Math.PI) / 180;
  const c = Math.cos(r);
  const sn = Math.sin(r);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const q of inkOf(p)) {
    const u = q.x * p.scale * (p.flip ? -1 : 1);
    const v = q.y * p.scale;
    const x = p.x + u * c - v * sn;
    const y = p.y + u * sn + v * c;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  return { minX: minX - half, maxX: maxX + half, minY: minY - half, maxY: maxY + half };
}

/** 그림을 좌우로 이보다 더 좁히지 않는다 (한 줄로 뭉치지 않게) */
const FIT_MIN_SQUEEZE = 0.2;
/** 이보다 더 눕히지 않는다 */
const FIT_MAX_TILT = 55;

/**
 * 자동 맞춤 — 조각을 코 자리 폭(width)에 꼭 맞추고 아래 끝을 바닥선(base)에 놓는다. 조각을 작게 줄이지 않는다.
 *  · lean 끔: 기울기는 그대로 두고 조각 사이만 바꾼다. 기울인 조각은 좁히면 서로 지나가므로(V → X) 벌리기만 한다
 *  · lean 켬: 그림을 좌우로 늘이거나 좁히듯 자리와 기울기를 같은 비율로 바꾼다. V 는 V, X 는 X 로 남고 높이도 그대로다
 * 폭에 안 들어가면 양옆 여백을 조금씩(room) 내주고, 그래도 안 되면 null.
 */
export function autoFit(parts: CustomPart[], inkOf: InkOf, width: number, base: number, half: number, lean = false, room = 0): CustomPart[] | null {
  if (!parts.length) return parts;
  const ext = (ps: CustomPart[]) => ps.map((p) => inkExtent(p, inkOf, half));
  const span = (ps: CustomPart[]) => {
    const e = ext(ps);
    return { minX: Math.min(...e.map((v) => v.minX)), maxX: Math.max(...e.map((v) => v.maxX)), maxY: Math.max(...e.map((v) => v.maxY)) };
  };
  const wide = (ps: CustomPart[]) => { const b = span(ps); return b.maxX - b.minX; };
  const mid = parts.reduce((a, p) => a + p.x, 0) / parts.length;
  const slope = (p: CustomPart) => Math.abs(Math.tan((p.rot * Math.PI) / 180));
  // 거의 누운 조각은 기울기를 건드리지 않는다
  const leans = (p: CustomPart) => slope(p) > 0.01 && slope(p) < 5;
  const at = (f: number) =>
    parts.map((p) => {
      const x = (p.x - mid) * f;
      if (!lean || !leans(p)) return { ...p, x };
      const r = (p.rot * Math.PI) / 180;
      const t = Math.atan2(Math.sin(r) * f * Math.sign(Math.cos(r)), Math.abs(Math.cos(r)));
      return { ...p, x, rot: (t * 180) / Math.PI + (Math.cos(r) < 0 ? 180 : 0), scale: p.scale * Math.abs(Math.cos(r) / Math.cos(t)) };
    });
  // 곧게 선 조각끼리는 떨어져 있었으면 맞춘 뒤에도 겹치지 않아야 한다
  const e0 = ext(parts);
  const pairs = parts.flatMap((a, i) => parts.map((b, j) => ({ i, j, ok: i < j && !leans(a) && !leans(b) }))).filter((q) => q.ok);
  const apart = (a: { minX: number; maxX: number }, b: { minX: number; maxX: number }) => a.maxX <= b.minX + 0.01 || b.maxX <= a.minX + 0.01;
  const keep = pairs.filter(({ i, j }) => apart(e0[i], e0[j]));
  const tilted = parts.some(leans);
  const fMin = !tilted ? 0 : lean ? FIT_MIN_SQUEEZE : 1;
  const steep = Math.max(0, ...parts.filter(leans).map(slope));
  const fMax = lean && tilted ? Math.max(1, Math.tan((FIT_MAX_TILT * Math.PI) / 180) / steep) : 40;
  for (const target of [width, width + room / 2, width + room]) {
    let lo = fMin;
    let hi = fMax;
    if (wide(at(hi)) <= target) lo = hi;
    for (let n = 0; n < 40 && lo < hi; n++) {
      const f = (lo + hi) / 2;
      if (wide(at(f)) > target) hi = f;
      else lo = f;
    }
    const out = at(lo);
    const e = ext(out);
    if (wide(out) > target + 0.1 || !keep.every(({ i, j }) => apart(e[i], e[j]))) continue;
    const b = span(out);
    const dx = -(b.minX + b.maxX) / 2;
    return out.map((p) => ({ ...p, rot: Math.round(p.rot), scale: Math.round(p.scale * 100) / 100, x: quarter(p.x + dx), y: quarter(p.y + base - b.maxY) }));
  }
  return null;
}
