import { NextResponse } from 'next/server';
import { authed } from '@/lib/server/auth';
import { jsonError } from '@/lib/server/http';
import { getThread } from '@/lib/server/github';
import { ghError, issueNumber, type IssueCtx } from '../shared';

export const dynamic = 'force-dynamic';

/** 문의 하나 — 본문 + 댓글 */
export const GET = authed(async (_req: Request, { params }: IssueCtx) => {
  const n = issueNumber((await params).number);
  if (!n) return jsonError(404, '문의를 찾을 수 없습니다.');
  try {
    return NextResponse.json(await getThread(n));
  } catch (e) {
    return ghError(e);
  }
});
