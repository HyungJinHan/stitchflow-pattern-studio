import { z } from 'zod';

/**
 * 공방 작품 카테고리 — 관리 페이지에서 만들고, 작품마다 하나씩 고른다.
 * 공방 설정(shop_site 한 줄)에 함께 저장한다. 작품을 가리키는 것은 이름이 아니라 id 라 이름을 고쳐도 분류가 남는다.
 */
export interface ShopKind {
  id: string;
  name: string;
}
/** 작품 id → 카테고리 id (없으면 분류 없음) */
export type WorkKinds = Record<string, string>;

export const KINDS_MAX = 20;
export const KIND_NAME_MAX = 12;
export const KIND_ID = /^c-[a-z0-9]{2,12}$/;

/** 메인 「최근에 뜬 작품」에 보일 수 · 작품 페이지에서 한 번에 보일 수 */
export const HOME_WORKS = 6;
export const WORKS_STEP = 12;

export const DEFAULT_KINDS: ShopKind[] = [
  { id: 'c-doll', name: '인형' },
  { id: 'c-keyring', name: '키링' },
  { id: 'c-bag', name: '가방' },
  { id: 'c-blanket', name: '담요 · 쿠션' },
  { id: 'c-hat', name: '모자' },
  { id: 'c-daily', name: '생활 소품' },
];

const unique = (list: string[]) => new Set(list).size === list.length;

export const kindsSchema = z
  .array(z.object({ id: z.string().regex(KIND_ID), name: z.string().trim().min(1).max(KIND_NAME_MAX) }))
  .max(KINDS_MAX)
  .refine((l) => unique(l.map((k) => k.id)) && unique(l.map((k) => k.name)), '같은 카테고리가 두 번 들어 있어요');
export const workKindsSchema = z.record(z.string().uuid(), z.string().regex(KIND_ID));

export const newKindId = () => `c-${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`;

/** 카테고리 이름으로 쓸 수 없는 까닭 (쓸 수 있으면 null). self: 이름을 고치는 카테고리 */
export function kindNameError(name: string, kinds: ShopKind[], self?: string): string | null {
  const n = name.trim();
  if (!n) return '이름을 적어 주세요.';
  if (n === '전체') return '「전체」는 작품 페이지에 늘 있는 버튼이라 쓸 수 없어요.';
  if (kinds.some((k) => k.id !== self && k.name === n)) return '같은 이름의 카테고리가 이미 있어요.';
  return null;
}

/** 지운 카테고리를 가리키는 분류는 없앤다 */
export function cleanWorkKinds(workKinds: WorkKinds, kinds: ShopKind[]): WorkKinds {
  const ids = new Set(kinds.map((k) => k.id));
  return Object.fromEntries(Object.entries(workKinds).filter(([, k]) => ids.has(k)));
}

/** 카테고리마다 작품 수 */
export function kindCounts(works: { id: string }[], workKinds: WorkKinds): Map<string, number> {
  const n = new Map<string, number>();
  for (const w of works) if (workKinds[w.id]) n.set(workKinds[w.id], (n.get(workKinds[w.id]) ?? 0) + 1);
  return n;
}

/** 작품을 다른 작품 자리로 옮긴 차례 — 거르거나 찾은 목록에서도 «눈에 보이는 앞 · 뒤 작품» 을 넘어간다 */
export function moveTo(ids: string[], id: string, target: string): string[] {
  const from = ids.indexOf(id);
  const to = ids.indexOf(target);
  if (from < 0 || to < 0 || from === to) return ids;
  const next = [...ids];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
