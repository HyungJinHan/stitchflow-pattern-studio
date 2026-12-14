import { NextResponse } from 'next/server';
import { updateProjectSchema } from '@/lib/schemas';
import { handle, jsonError } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const project = await getRepository().get((await params).id);
  return project ? NextResponse.json(project) : jsonError(404, '작품을 찾을 수 없습니다.');
});

export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const patch = updateProjectSchema.parse(await req.json());
  const project = await getRepository().update((await params).id, patch);
  return project ? NextResponse.json(project) : jsonError(404, '작품을 찾을 수 없습니다.');
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  await getRepository().remove((await params).id);
  return new NextResponse(null, { status: 204 });
});
