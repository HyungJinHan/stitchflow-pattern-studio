import { jsonError } from '@/lib/server/http';

export type IssueCtx = { params: Promise<{ number: string }> };

/** 주소의 문의 번호 (양의 정수가 아니면 null) */
export function issueNumber(raw: string): number | null {
  return /^\d{1,9}$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
}

/** GitHub 연동 오류 → 응답 (404 · 409 는 그대로, 나머지는 502) */
export function ghError(e: unknown) {
  const status = (e as { status?: number })?.status;
  const msg = e instanceof Error ? e.message : String(e);
  return jsonError(status === 404 || status === 409 ? status : 502, msg);
}
