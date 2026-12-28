import { NextResponse } from 'next/server';
import { issueSchema } from '@/lib/schemas';
import { createIssue, githubStatus, listIssues } from '@/lib/server/github';
import { authed } from '@/lib/server/auth';
import { ghError } from './shared';

export const dynamic = 'force-dynamic';

export const GET = authed(async () => {
  // 목록 조회 실패(레이트 리밋 등)는 이슈 등록을 막지 않도록 에러 메시지만 함께 돌려준다
  try {
    return NextResponse.json({ ...githubStatus(), issues: await listIssues(), error: null });
  } catch (e) {
    return NextResponse.json({ ...githubStatus(), issues: [], error: e instanceof Error ? e.message : String(e) });
  }
});

export const POST = authed(async (req: Request) => {
  const input = issueSchema.parse(await req.json());
  try {
    return NextResponse.json(await createIssue(input), { status: 201 });
  } catch (e) {
    return ghError(e);
  }
});
