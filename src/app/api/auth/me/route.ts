import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/server/auth';
import { handle } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req: Request) => {
  const user = await requireUser(req, { allowMustChange: true });
  return NextResponse.json(user ? { username: user.username, mustChangePassword: user.mustChangePassword } : { username: null, mustChangePassword: false });
});
