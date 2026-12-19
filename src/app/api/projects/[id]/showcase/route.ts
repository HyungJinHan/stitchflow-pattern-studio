import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { showcaseSchema } from '@/lib/schemas';
import { authed } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';

type Ctx = { params: Promise<{ id: string }> };

/** 공방 사이트에 보이기 켜고 끄기 · 짧은 소개 — 도안 저장과 따로, 누르는 즉시 저장한다 */
export const PUT = authed(async (req: Request, { params }: Ctx) => {
  const body = showcaseSchema.parse(await req.json());
  const { id } = await params;
  const repo = getRepository();
  const cur = await repo.get(id);
  if (!cur) return apiError(404, 'projectNotFound');
  if (body.on && !cur.photoUrl) return apiError(400, 'showcaseNeedsPhoto');
  const project = await repo.setShowcase(id, { on: body.on, intro: body.intro.trim() });
  revalidatePath('/shop');
  return project ? NextResponse.json(project) : apiError(404, 'projectNotFound');
});
