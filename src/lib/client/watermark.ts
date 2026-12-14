'use client';

import { useEffect, useState } from 'react';

/**
 * 도안 출력 · PNG · PDF 저장에 넣는 워터마크 로고.
 * 리포의 public/brand/watermark.png (배경이 투명한 PNG) 를 쓴다. 파일이 없으면 워터마크 없이 동작한다.
 */
export const WATERMARK_URL = '/brand/watermark.png';

export function useWatermark() {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setImage(img);
    img.onerror = () => setImage(null);
    img.src = WATERMARK_URL;
  }, []);

  return { image, url: image ? WATERMARK_URL : null };
}
