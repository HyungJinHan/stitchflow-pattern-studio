import { NextResponse } from 'next/server';
import { commentSchema } from '@/lib/schemas';
import { authed } from '@/lib/server/auth';
import { jsonError } from '@/lib/server/http';
import { addComment } from '@/lib/server/github';
import { ghError, issueNumber, type IssueCtx } from '../../shared';

export const dynamic = 'force-dynamic';

/** 앱 사용자의 답글 (서버 토큰으로 대신 등록) */
export const POST = authed(async (req: Request, { params }: IssueCtx) => {
  const n = issueNumber((await params).number);
  if (!n) return jsonError(404, '문의를 찾을 수 없습니다.');
  const { body } = commentSchema.parse(await req.json());
  try {
    return NextResponse.json(await addComment(n, body), { status: 201 });
  } catch (e) {
    return ghError(e);
  }
});
