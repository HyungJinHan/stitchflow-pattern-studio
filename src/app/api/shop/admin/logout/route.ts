import { NextResponse } from 'next/server';
import { SHOP_ADMIN_COOKIE } from '@/lib/server/session';

export function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SHOP_ADMIN_COOKIE);
  return res;
}
