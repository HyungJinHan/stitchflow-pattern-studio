import { NextResponse } from 'next/server';
import { authed } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { photoCacheControl } from '@/lib/photo';
import { getRepository, type PhotoUpload } from '@/lib/server/repository';

type Ctx = { params: Promise<{ id: string }> };

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_THUMB_BYTES = 512 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * 사진은 이 경로가 직접 내려준다. 주소의 ?v= 가 지금 사진과 같으면 브라우저가 1년간 캐시하므로
 * 같은 사진을 다시 볼 때 Supabase 전송량이 들지 않는다. ?size=thumb 는 목록 카드용 작은 사진.
 */
export const GET = authed(async (req: Request, { params }: Ctx) => {
  const url = new URL(req.url);
  const size = url.searchParams.get('size') === 'thumb' ? 'thumb' : 'full';
  const photo = await getRepository().getPhoto((await params).id, size);
  if (!photo) return apiError(404, 'photoNotFound');
  if (photo.redirect) return NextResponse.redirect(photo.redirect);
  return new NextResponse(Buffer.from(photo.bytes!), {
    headers: {
      'Content-Type': photo.contentType!,
      'Cache-Control': photoCacheControl(url.searchParams.get('v'), photo.version),
    },
  });
});

const toUpload = async (file: File): Promise<PhotoUpload> => ({
  bytes: new Uint8Array(await file.arrayBuffer()),
  contentType: file.type,
});

export const POST = authed(async (req: Request, { params }: Ctx) => {
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return apiError(400, 'fileRequired');
  if (!ALLOWED.includes(file.type)) return apiError(415, 'photoType');
  if (file.size > MAX_BYTES) return apiError(413, 'photoSize');
  const thumb = form.get('thumb');
  if (thumb !== null) {
    if (!(thumb instanceof File) || !ALLOWED.includes(thumb.type)) return apiError(415, 'thumbType');
    if (thumb.size > MAX_THUMB_BYTES) return apiError(413, 'thumbSize');
  }
  const { id } = await params;
  await getRepository().putPhoto(id, await toUpload(file), thumb instanceof File ? await toUpload(thumb) : undefined);
  return NextResponse.json(await getRepository().get(id));
});

export const DELETE = authed(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  await getRepository().removePhoto(id);
  return NextResponse.json(await getRepository().get(id));
});
