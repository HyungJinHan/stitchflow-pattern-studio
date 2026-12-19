import { NextResponse } from 'next/server';
import { handle } from '@/lib/server/http';
import { getRepository } from '@/lib/server/repository';
import { stripJpegMeta } from '@/lib/showcase';

type Ctx = { params: Promise<{ id: string }> };

const notFound = () => new NextResponse(null, { status: 404 });

/**
 * 공방 사이트용 완성 사진 — 로그인 없이 열린다.
 * «공방 사이트에 보이기» 를 켠 작품만 내주고, 사진 속 정보(촬영 위치 등)는 지워서 보낸다.
 */
export const GET = handle(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound();
  const repo = getRepository();
  const project = await repo.get(id);
  if (!project?.showcase?.on || !project.photoUrl) return notFound();
  const url = new URL(req.url);
  const photo = await repo.getPhoto(id, url.searchParams.get('size') === 'thumb' ? 'thumb' : 'full');
  // 아주 큰 예전 사진(외부 주소로 넘기는 것)은 정보를 지울 수 없어 내보내지 않는다
  if (!photo?.bytes) return notFound();
  const bytes = photo.contentType === 'image/jpeg' ? stripJpegMeta(photo.bytes) : photo.bytes;
  const fresh = url.searchParams.get('v') === photo.version;
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      'Content-Type': photo.contentType!,
      // 사진이 바뀌면 주소(?v=)도 바뀐다. 보이기를 끄면 하루 안에 캐시에서도 빠진다
      'Cache-Control': fresh ? 'public, max-age=3600, s-maxage=86400' : 'no-cache',
    },
  });
});
