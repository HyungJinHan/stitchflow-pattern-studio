import { NextResponse } from 'next/server';
import { authed } from '@/lib/server/auth';
import { githubStatus } from '@/lib/server/github';
import { getRepository } from '@/lib/server/repository';

export const dynamic = 'force-dynamic';

export const GET = authed(async () =>
  NextResponse.json({
    storage: getRepository().kind,
    github: githubStatus(),
  }),
);
