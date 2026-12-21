/**
 * 작품 정보 「뜬 날」 — 달력으로 고른 날짜는 «2026-12-10» 으로 저장하고 «26.12.10 (목)» 으로 보인다 (좁은 칸 두 개에 요일까지 한 줄로 들어가게 해는 두 자리로 줄인다).
 * 달력 전에 글로 적어 둔 값(«12/10», «2026년 12월 10일»)은 읽을 수 있으면 날짜로 보여 주고,
 * 못 읽는 글(«12월 말쯤»)은 날짜를 새로 고를 때 메모 칸 끝으로 옮겨 잃지 않게 한다.
 */

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

const pad = (n: number) => String(n).padStart(2, '0');

export const toIsoDate = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

export const todayIso = (now = new Date()) => toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());

function valid(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1) return null;
  const dt = new Date(y, m - 1, d);
  return dt.getMonth() === m - 1 && dt.getDate() === d ? toIsoDate(y, m, d) : null;
}

/** 글로 적은 날짜를 «YYYY-MM-DD» 로 — 해가 없으면 올해로 본다. 못 읽으면 null */
export function parseLooseDate(text: string | undefined, now = new Date()): string | null {
  if (!text) return null;
  // 끝의 요일 «(목)» · «목요일» 은 떼고 읽는다
  const s = text.trim().replace(/\s*\(?\s*[일월화수목금토](요일)?\s*\)?\s*$/, '').trim();
  let m = s.match(/^(\d{4})\s*(?:[-./]|년)\s*(\d{1,2})\s*(?:[-./]|월)\s*(\d{1,2})\s*(?:일|\.)?$/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})\s*(?:[./]|월)\s*(\d{1,2})\s*(?:일|\.)?$/);
  if (m) return valid(now.getFullYear(), +m[1], +m[2]);
  return null;
}

/** «2026-12-10» → «26.12.10 (목)» */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${String(y).slice(2)}.${pad(m)}.${pad(d)} (${WEEK[new Date(y, m - 1, d).getDay()]})`;
}

/** 달력 한 달 칸 — 앞쪽 빈칸(null) 뒤로 1일부터 말일까지 */
export function monthCells(y: number, m: number): (number | null)[] {
  const first = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  return [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
}

/** 메모 끝에 못 읽은 예전 날짜 글을 붙인다 */
export function keepOldDate(memo: string | undefined, label: string, old: string): string {
  const line = `${label}: ${old}`;
  return memo?.trim() ? `${memo.trimEnd()}\n${line}` : line;
}
