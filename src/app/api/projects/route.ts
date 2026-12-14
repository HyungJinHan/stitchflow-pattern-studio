import { NextResponse } from 'next/server';
import { defaultProjectData } from '@/lib/crochet/presets';
import { createProjectSchema } from '@/lib/schemas';
import { authed } from '@/lib/server/auth';
import { getRepository } from '@/lib/server/repository';

export const dynamic = 'force-dynamic';

export const GET = authed(async () => NextResponse.json(await getRepository().list()));

export const POST = authed(async (req: Request) => {
  const body = createProjectSchema.parse(await req.json());
  const project = await getRepository().create(body.title, body.data ?? defaultProjectData());
  return NextResponse.json(project, { status: 201 });
});
