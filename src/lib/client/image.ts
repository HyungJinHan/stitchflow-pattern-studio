import { THUMB_SIDE } from '@/lib/photo';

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
