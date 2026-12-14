import { NextResponse } from 'next/server';
import { z } from 'zod';
import { env } from '@/lib/server/env';
import { handle, jsonError } from '@/lib/server/http';
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession } from '@/lib/server/session';

// 임시 비밀번호 잠금 로그인. 개인 계정 기능 도입 시 교체 예정.
export const POST = handle(async (req: Request) => {
  const { password } = z.object({ password: z.string().min(1).max(200) }).parse(await req.json());
  if (!env.appPassword) return jsonError(400, '잠금이 설정되어 있지 않습니다.');
  if (password !== env.appPassword) {
    await new Promise((r) => setTimeout(r, 600));
    return jsonError(401, '비밀번호가 맞지 않습니다.');
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await signSession(env.sessionSecret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
  return res;
});
