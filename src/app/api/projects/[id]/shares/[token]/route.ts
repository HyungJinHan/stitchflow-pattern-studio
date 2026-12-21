import { NextResponse } from 'next/server';
import { sharePatchSchema } from '@/lib/schemas';
import { authed } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';
import { newShareToken } from '@/lib/share';

type Ctx = { params: Promise<{ id: string; token: string }> };

/** 링크 켜고 끄기 · 이름 · 작품 정보 보이기 · 새 주소로 다시 만들기 */
export const PATCH = authed(async (req: Request, { params }: Ctx) => {
  const body = sharePatchSchema.parse(await req.json());
  const { id, token } = await params;
  const repo = getRepository();
  const shares = await repo.listShares(id);
  if (!shares) return apiError(404, 'projectNotFound');
  const i = shares.findIndex((s) => s.token === token);
  if (i < 0) return apiError(404, 'shareNotFound');
  const cur = shares[i];
  const next = {
    ...cur,
    ...(body.name !== undefined && { name: body.name }),
    ...(body.on !== undefined && { on: body.on }),
    ...(body.info !== undefined && { info: body.info }),
    ...(body.renew && { token: newShareToken() }),
  };
  const saved = await repo.setShares(id, shares.with(i, next));
  return saved ? NextResponse.json(saved) : apiError(404, 'projectNotFound');
});

export const DELETE = authed(async (_req: Request, { params }: Ctx) => {
  const { id, token } = await params;
  const repo = getRepository();
  const shares = await repo.listShares(id);
  if (!shares) return apiError(404, 'projectNotFound');
  const saved = await repo.setShares(id, shares.filter((s) => s.token !== token));
  return saved ? NextResponse.json(saved) : apiError(404, 'projectNotFound');
});
