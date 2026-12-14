import { NextResponse } from 'next/server';
import { defaultProjectData } from '@/lib/crochet/presets';
import { createProjectSchema } from '@/lib/schemas';
import { handle } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => NextResponse.json(await getRepository().list()));

export const POST = handle(async (req: Request) => {
  const body = createProjectSchema.parse(await req.json());
  const project = await getRepository().create(body.title, body.data ?? defaultProjectData());
  return NextResponse.json(project, { status: 201 });
});
