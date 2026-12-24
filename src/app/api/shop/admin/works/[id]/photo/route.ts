import { NextResponse } from 'next/server';
import { photoCacheControl } from '@/lib/photo';
import { apiError } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';
import { shopAdminOnly } from '@/lib/server/shopAdmin';

/** 관리 화면의 작품 사진 (숨긴 작품 포함) — 뜨개노트 로그인 없이 공방 관리 로그인만으로 보인다. ?size=thumb 는 작은 사진 */
export const GET = shopAdminOnly(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const url = new URL(req.url);
  const photo = await getRepository().getPhoto((await params).id, url.searchParams.get('size') === 'thumb' ? 'thumb' : 'full');
  if (!photo) return apiError(404, 'photoNotFound');
  if (photo.redirect) return NextResponse.redirect(photo.redirect);
  return new NextResponse(Buffer.from(photo.bytes!), {
    headers: { 'Content-Type': photo.contentType!, 'Cache-Control': photoCacheControl(url.searchParams.get('v'), photo.version) },
  });
});
