import { NextResponse } from 'next/server';
import { z } from 'zod';
import { DUMMY_HASH, verifyPassword } from '@/lib/auth/password';
import { getUserStore, LOCK_AFTER, LOCK_MS, sessionCookie } from '@/lib/server/auth';
import { handle, jsonError } from '@/lib/server/http';

const bodySchema = z.object({
  username: z.string().min(1).max(60),
  password: z.string().min(1).max(200),
});

const FAIL = '아이디 또는 비밀번호가 맞지 않습니다.';

export const POST = handle(async (req: Request) => {
  const { username, password } = bodySchema.parse(await req.json());
  const users = getUserStore();
  const user = await users.findByUsername(username);

  // 아이디가 없어도 같은 시간이 걸리게 (아이디 존재 여부를 흘리지 않는다)
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

  if (user?.lockedUntil && user.lockedUntil > Date.now()) {
    const min = Math.ceil((user.lockedUntil - Date.now()) / 60000);
    return jsonError(429, `로그인 실패가 많아 잠겼습니다. ${min}분 뒤에 다시 시도해 주세요.`);
  }
  if (!user || !ok) {
    if (user) await users.recordFailure(user.id, LOCK_AFTER, LOCK_MS);
    await new Promise((r) => setTimeout(r, 400));
    return jsonError(401, FAIL);
  }

  await users.clearFailures(user.id);
  const cookie = await sessionCookie(user);
  const res = NextResponse.json({ ok: true, mustChangePassword: user.mustChangePassword });
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  return res;
});
