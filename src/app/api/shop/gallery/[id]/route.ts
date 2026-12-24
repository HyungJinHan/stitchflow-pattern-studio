import { NextResponse } from 'next/server';
import { GALLERY_ID, usedPhotoIds } from '@/lib/shopSite';
import { handle } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';

type Ctx = { params: Promise<{ id: string }> };

const notFound = () => new NextResponse(null, { status: 404 });

/** 공방 사진 — 로그인 없이 열린다. 저장해서 공방 사이트에 올린 사진만 내준다 */
export const GET = handle(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  if (!GALLERY_ID.test(id)) return notFound();
  const repo = getRepository();
  if (!usedPhotoIds(await repo.getShopSite()).has(id)) return notFound();
  const photo = await repo.getGalleryPhoto(id, new URL(req.url).searchParams.get('size') === 'thumb' ? 'thumb' : 'full');
  if (!photo?.bytes) return notFound();
  return new NextResponse(Buffer.from(photo.bytes), {
    // 사진을 바꾸면 이름(주소)이 바뀐다. 목록에서 빼면 하루 안에 캐시에서도 빠진다
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
  });
});
