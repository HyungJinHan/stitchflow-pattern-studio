/** 목록을 쪽으로 나누기 — 쪽 번호와 «더 보기» 가 같이 쓴다 (쪽은 1부터) */

export const pageCount = (total: number, size: number) => Math.max(1, Math.ceil(total / size));

/** 없는 쪽(지우거나 찾아서 줄었을 때)은 있는 쪽으로 */
export const clampPage = (page: number, total: number, size: number) => Math.min(Math.max(1, Math.floor(page) || 1), pageCount(total, size));

/** 그 쪽에 보일 것과 자리 — «22개 중 1~12번째» 의 from · to */
export function pageOf<T>(items: T[], page: number, size: number): { page: number; pages: number; items: T[]; from: number; to: number } {
  const at = clampPage(page, items.length, size);
  const from = (at - 1) * size;
  const shown = items.slice(from, from + size);
  return { page: at, pages: pageCount(items.length, size), items: shown, from: shown.length ? from + 1 : 0, to: from + shown.length };
}

/** 줄에 놓을 번호 — 5쪽까지는 모두, 넘으면 다섯 자리로 줄인다 (null = …). 휴대폰 한 줄에 들어가는 수다 */
export function pageNumbers(page: number, pages: number): (number | null)[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, null, pages];
  if (page >= pages - 2) return [1, null, pages - 2, pages - 1, pages];
  return [1, null, page, null, pages];
}
