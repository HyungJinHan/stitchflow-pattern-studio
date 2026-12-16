import { NextResponse } from 'next/server';
import { updateProjectSchema } from '@/lib/schemas';
import { authed } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';

type Ctx = { params: Promise<{ id: string }> };

export const GET = authed(async (_req: Request, { params }: Ctx) => {
  const project = await getRepository().get((await params).id);
  return project ? NextResponse.json(project) : await apiError(404, 'projectNotFound');
});

export const PUT = authed(async (req: Request, { params }: Ctx) => {
  const patch = updateProjectSchema.parse(await req.json());
  const project = await getRepository().update((await params).id, patch);
  return project ? NextResponse.json(project) : await apiError(404, 'projectNotFound');
});

export const DELETE = authed(async (_req: Request, { params }: Ctx) => {
  await getRepository().remove((await params).id);
  return new NextResponse(null, { status: 204 });
});
