import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { GALLERY_ID, GALLERY_MAX } from '@/lib/shopSite';
import { stripJpegMeta } from '@/lib/showcase';
import { apiError } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';
import { shopAdminOnly } from '@/lib/server/shopAdmin';

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_THUMB_BYTES = 512 * 1024;

const jpeg = async (f: File) => ({ bytes: stripJpegMeta(new Uint8Array(await f.arrayBuffer())), contentType: 'image/jpeg' });

/**
 * 공방 사진 올리기 — 화면에서 JPEG 로 줄여 보낸 사진과 썸네일. 사진 속 정보(촬영 위치 등)는 여기서 한 번 더 지운다.
 * 올린 사진은 «저장하고 사이트에 올리기» 를 눌러야 공방 사이트에 나온다.
 */
export const POST = shopAdminOnly(async (req: Request) => {
  const form = await req.formData();
  const file = form.get('file');
  const thumb = form.get('thumb');
  if (!(file instanceof File) || !(thumb instanceof File)) return apiError(400, 'fileRequired');
  if (file.type !== 'image/jpeg' || thumb.type !== 'image/jpeg') return apiError(415, 'photoType');
  if (file.size > MAX_BYTES) return apiError(413, 'photoSize');
  if (thumb.size > MAX_THUMB_BYTES) return apiError(413, 'thumbSize');
  const repo = getRepository();
  if ((await repo.getShopSite()).gallery.length >= GALLERY_MAX) return apiError(400, 'galleryFull', { max: GALLERY_MAX });
  const id = `g-${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
  await repo.putGalleryPhoto(id, await jpeg(file), await jpeg(thumb));
  return NextResponse.json({ id });
});

/** 관리 화면에서 보는 사진 (아직 저장 안 한 사진도) */
export const GET = shopAdminOnly(async (req: Request) => {
  const url = new URL(req.url);
  const id = url.searchParams.get('id') ?? '';
  if (!GALLERY_ID.test(id)) return apiError(404, 'photoNotFound');
  const photo = await getRepository().getGalleryPhoto(id, url.searchParams.get('size') === 'thumb' ? 'thumb' : 'full');
  if (!photo?.bytes) return apiError(404, 'photoNotFound');
  return new NextResponse(Buffer.from(photo.bytes), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' } });
});

/** 저장하지 않은 채 뺀 사진 지우기 — 이미 공방 사이트에 나간 사진은 저장할 때 지운다 */
export const DELETE = shopAdminOnly(async (req: Request) => {
  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!GALLERY_ID.test(id)) return apiError(404, 'photoNotFound');
  const repo = getRepository();
  if (!(await repo.getShopSite()).gallery.some((p) => p.id === id)) await repo.removeGalleryPhoto(id);
  return new NextResponse(null, { status: 204 });
});
