import { NextResponse } from 'next/server';
import { authed } from '@/lib/server/auth';
import { jsonError } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';

type Ctx = { params: Promise<{ id: string }> };

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

export const GET = authed(async (_req: Request, { params }: Ctx) => {
  const photo = await getRepository().getPhoto((await params).id);
  if (!photo) return jsonError(404, '사진이 없습니다.');
  if (photo.redirect) return NextResponse.redirect(photo.redirect);
  return new NextResponse(Buffer.from(photo.bytes!), {
    headers: { 'Content-Type': photo.contentType!, 'Cache-Control': 'private, max-age=60' },
  });
});

export const POST = authed(async (req: Request, { params }: Ctx) => {
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return jsonError(400, 'file 필드가 필요합니다.');
  if (!ALLOWED.includes(file.type)) return jsonError(415, 'JPG, PNG, WEBP 만 올릴 수 있습니다.');
  if (file.size > MAX_BYTES) return jsonError(413, '5MB 이하 사진만 올릴 수 있습니다.');
  const { id } = await params;
  await getRepository().putPhoto(id, new Uint8Array(await file.arrayBuffer()), file.type);
  return NextResponse.json(await getRepository().get(id));
});

export const DELETE = authed(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  await getRepository().removePhoto(id);
  return NextResponse.json(await getRepository().get(id));
});
