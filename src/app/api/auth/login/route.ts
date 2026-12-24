import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkPassword, sessionCookie } from '@/lib/server/auth';
import { handle } from '@/lib/server/http';

const bodySchema = z.object({
  username: z.string().min(1).max(60),
  password: z.string().min(1).max(200),
});

export const POST = handle(async (req: Request) => {
  const { username, password } = bodySchema.parse(await req.json());
  const user = await checkPassword(username, password);
  if (user instanceof Response) return user;
  const cookie = await sessionCookie(user);
  const res = NextResponse.json({ ok: true, mustChangePassword: user.mustChangePassword });
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  return res;
});
