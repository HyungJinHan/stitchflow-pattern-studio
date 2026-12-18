/** 작품 파츠 칩 접기 — 파츠가 많으면 몇 개만 보이고 «+ N개 더» 로 묶는다 */

/** 파츠가 이보다 많으면 접는다 (12-18 형진님) */
export const PART_FOLD_OVER = 6;
/** 접었을 때 보이는 파츠 수 */
export const PART_FOLD_SHOW = 5;

/** 접었을 때 보일 파츠: 앞에서 5개, 고른 파츠가 뒤쪽이면 다섯째 자리에 넣는다 */
export function visibleParts<T extends { id: string }>(parts: T[], activeId: string): T[] {
  if (parts.length <= PART_FOLD_OVER) return parts;
  const head = parts.slice(0, PART_FOLD_SHOW);
  if (head.some((p) => p.id === activeId)) return head;
  const active = parts.find((p) => p.id === activeId);
  return active ? [...head.slice(0, PART_FOLD_SHOW - 1), active] : head;
}
