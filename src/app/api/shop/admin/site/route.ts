import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { SHOWCASE_INTRO_MAX, WORK_TITLE_MAX } from '@/lib/showcase';
import { shopSiteSchema, usedPhotoIds } from '@/lib/shopSite';
import { apiError } from '@/lib/server/http';
import { getRepository, ShopTableMissing } from '@/lib/server/repository';
import { shopAdminOnly } from '@/lib/server/shopAdmin';

/** 공방 관리 — 지금 설정과 공개 작품 목록 */
export const GET = shopAdminOnly(async () => {
  const repo = getRepository();
  const [site, works] = await Promise.all([repo.getShopSite(), repo.listShopWorks()]);
  return NextResponse.json({ site, works });
});

const bodySchema = z.object({
  site: shopSiteSchema,
  works: z
    .array(z.object({ id: z.string().uuid(), on: z.boolean(), intro: z.string().max(SHOWCASE_INTRO_MAX), title: z.string().trim().min(1).max(WORK_TITLE_MAX).optional() }))
    .max(500),
});

/**
 * «저장하고 사이트에 올리기» — 글 · 첫 화면 사진 · 공방 소개 사진 · 작품 순서를 한 번에 저장하고, 보이기 · 짧은 소개 · 이름이 바뀐 작품만 고친다.
 * 이름은 뜨개노트의 작품 이름 그대로다(따로 두지 않는다).
 * 이제 안 쓰는 사진 파일은 저장한 뒤에 지운다.
 */
export const PUT = shopAdminOnly(async (req: Request) => {
  const { site, works } = bodySchema.parse(await req.json());
  const repo = getRepository();
  const prev = await repo.getShopSite();
  const had = usedPhotoIds(prev);
  const keep = usedPhotoIds(site);
  // 새로 넣은 사진은 실제로 올라가 있어야 한다
  for (const id of keep) {
    if (!had.has(id) && !(await repo.getGalleryPhoto(id, 'thumb'))) return apiError(400, 'galleryUnknownPhoto');
  }
  try {
    await repo.saveShopSite(site);
  } catch (e) {
    if (e instanceof ShopTableMissing) return apiError(503, 'shopTableMissing');
    throw e;
  }
  const current = new Map((await repo.listShopWorks()).map((w) => [w.id, w]));
  for (const w of works) {
    const c = current.get(w.id);
    const intro = w.intro.trim();
    if (c && (c.on !== w.on || c.intro !== intro)) await repo.setShowcase(w.id, { on: w.on, intro });
    if (c && w.title && c.title !== w.title) await repo.update(w.id, { title: w.title });
  }
  await Promise.all([...had].filter((id) => !keep.has(id)).map((id) => repo.removeGalleryPhoto(id).catch(() => undefined)));
  revalidatePath('/shop');
  const [saved, list] = await Promise.all([repo.getShopSite(), repo.listShopWorks()]);
  return NextResponse.json({ site: saved, works: list });
});
