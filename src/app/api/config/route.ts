import { NextResponse } from 'next/server';
import { env } from '@/lib/server/env';
import { githubStatus } from '@/lib/server/github';
import { getRepository } from '@/lib/server/repository';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({
    storage: getRepository().kind,
    github: githubStatus(),
    locked: Boolean(env.appPassword),
  });
}
