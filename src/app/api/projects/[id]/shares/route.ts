import { NextResponse } from 'next/server';
import { shareCreateSchema } from '@/lib/schemas';
import { authed } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';
import { newShareToken, SHARE_MAX, type ShareLink } from '@/lib/share';

type Ctx = { params: Promise<{ id: string }> };

/** 이 작품의 보기 전용 링크 목록 */
export const GET = authed(async (_req: Request, { params }: Ctx) => {
  const shares = await getRepository().listShares((await params).id);
  return shares ? NextResponse.json(shares) : await apiError(404, 'projectNotFound');
});

/** 새 링크 만들기 — 받는 사람 이름은 워터마크에 들어간다 */
export const POST = authed(async (req: Request, { params }: Ctx) => {
  const body = shareCreateSchema.parse(await req.json());
  const { id } = await params;
  const repo = getRepository();
  const shares = await repo.listShares(id);
  if (!shares) return apiError(404, 'projectNotFound');
  if (shares.length >= SHARE_MAX) return apiError(400, 'shareTooMany', { max: SHARE_MAX });
  const link: ShareLink = { token: newShareToken(), name: body.name, on: true, info: body.info, createdAt: new Date().toISOString() };
  const saved = await repo.setShares(id, [link, ...shares]);
  return saved ? NextResponse.json(saved, { status: 201 }) : apiError(404, 'projectNotFound');
});
