import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkNewPassword, hashPassword, verifyPassword } from '@/lib/auth/password';
import { getUserStore, requireUser, sessionCookie } from '@/lib/server/auth';
import { apiError, handle } from '@/lib/server/http';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/auth/rules';

const bodySchema = z.object({
  current: z.string().min(1).max(200),
  next: z.string().max(200),
});

/** 비밀번호 변경: 지금 비밀번호 확인 → 새 비밀번호 해시 저장 → 새 세션 발급 (다른 기기 세션은 무효) */
export const POST = handle(async (req: Request) => {
  const user = await requireUser(req, { allowMustChange: true });
  if (!user) return apiError(400, 'noAuthMode');

  const { current, next } = bodySchema.parse(await req.json());
  if (!(await verifyPassword(current, user.passwordHash))) return apiError(400, 'wrongCurrent');
  const problem = checkNewPassword(next, { username: user.username, current });
  if (problem) return apiError(400, `rule.${problem}`, { min: PASSWORD_MIN, max: PASSWORD_MAX });

  const updated = await getUserStore().setPassword(user.id, await hashPassword(next));
  const cookie = await sessionCookie(updated);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  return res;
});
