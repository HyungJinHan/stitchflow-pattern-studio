import { THUMB_SIDE } from '@/lib/photo';
import { ICON_SIDE } from '@/lib/shopIcons';

/** 업로드 전 사진 축소 (긴 변 1600px, JPEG) — 무료 스토리지 용량 절약 */
export async function resizeImage(file: Blob | ImageBitmap, maxSide = 1600, quality = 0.85): Promise<Blob> {
  const bitmap = file instanceof Blob ? await createImageBitmap(file) : file;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('이미지 변환 실패'))), 'image/jpeg', quality),
  );
}

/** 업로드할 사진과 목록 카드용 썸네일을 한 번에 만든다 */
export async function preparePhoto(file: File): Promise<{ photo: Blob; thumb: Blob }> {
  const bitmap = await createImageBitmap(file);
  try {
    return { photo: await resizeImage(bitmap), thumb: await resizeImage(bitmap, THUMB_SIDE, 0.8) };
  } finally {
    bitmap.close();
  }
}

/** 배경이 투명하지 않아 아이콘으로 쓸 수 없는 그림 */
export class IconHasBackground extends Error {}

/**
 * 공방 아이콘으로 쓸 그림 — 둘레의 빈 곳을 잘라 정사각형 가운데에 앉힌 작은 PNG(data 주소).
 * 색은 화면에서 한 가지로 칠하므로 모양(투명도)만 남긴다. SVG 도 그림으로 한 번 그려서 안의 코드는 남지 않는다.
 */
export async function prepareIcon(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // 크기가 적히지 않은 SVG 는 0 으로 온다
    const iw = img.naturalWidth || 512;
    const ih = img.naturalHeight || 512;
    const scale = 512 / Math.max(iw, ih);
    const w = Math.max(1, Math.round(iw * scale));
    const h = Math.max(1, Math.round(ih * scale));
    const src = document.createElement('canvas');
    src.width = w;
    src.height = h;
    const ctx = src.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h);
    let [x0, y0, x1, y1, solid] = [w, h, -1, -1, 0];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const at = (y * w + x) * 4;
        const a = px.data[at + 3];
        px.data[at] = px.data[at + 1] = px.data[at + 2] = 0;
        if (a < 16) continue;
        solid++;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    // 아무것도 없거나, 그림이 네모를 거의 다 채우면(배경이 있는 사진) 모양이 보이지 않는다
    if (!solid || solid > bw * bh * 0.95) throw new IconHasBackground();
    ctx.putImageData(px, 0, 0);
    const out = document.createElement('canvas');
    out.width = out.height = ICON_SIDE;
    // 준비된 아이콘과 같은 크기로 보이게 둘레를 조금 비운다
    const room = ICON_SIDE * 0.8;
    const k = room / Math.max(bw, bh);
    const o = out.getContext('2d')!;
    o.imageSmoothingQuality = 'high';
    o.drawImage(src, x0, y0, bw, bh, (ICON_SIDE - bw * k) / 2, (ICON_SIDE - bh * k) / 2, bw * k, bh * k);
    return out.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}
