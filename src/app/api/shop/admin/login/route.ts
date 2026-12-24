import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkPassword, sessionCookie } from '@/lib/server/auth';
import { apiError, handle } from '@/lib/server/http';
import { isShopAdmin } from '@/lib/server/shopAdmin';

const bodySchema = z.object({
  username: z.string().min(1).max(60),
  password: z.string().min(1).max(200),
});

/** 공방 관리 로그인 — 계정은 뜨개노트와 같고, 쿠키는 따로다 (뜨개노트에는 로그인되지 않는다) */
export const POST = handle(async (req: Request) => {
  const { username, password } = bodySchema.parse(await req.json());
  const user = await checkPassword(username, password);
  if (user instanceof Response) return user;
  if (!isShopAdmin(user)) return apiError(403, 'shopAdminOnly');
  if (user.mustChangePassword) return apiError(403, 'shopChangePassword');
  const cookie = await sessionCookie(user, 'shop1');
  const res = NextResponse.json({ ok: true });
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  return res;
});
