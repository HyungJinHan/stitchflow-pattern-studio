import { describe, expect, it } from 'vitest';
import { hasThumb, newPhotoName, photoCacheControl, photoUrls, photoVersion, thumbPathOf } from './photo';

describe('사진 경로 규칙', () => {
  it('새 이름은 p- 로 시작하고 시각마다 다르다', () => {
    expect(newPhotoName(1000)).toBe('p-rs');
    expect(newPhotoName(1000)).not.toBe(newPhotoName(2000));
  });

  it('버전은 확장자를 뺀 파일 이름', () => {
    expect(photoVersion('abc/p-k1.jpg')).toBe('p-k1');
    expect(photoVersion('abc/cover')).toBe('cover');
    expect(photoVersion('abc.png')).toBe('abc');
  });

  it('예전 사진(cover, id.jpg)은 썸네일이 없다', () => {
    expect(hasThumb('abc/cover')).toBe(false);
    expect(hasThumb('abc.jpg')).toBe(false);
    expect(hasThumb('abc/p-k1.jpg')).toBe(true);
    expect(hasThumb('abc-p-k1.jpg')).toBe(false);
  });

  it('썸네일 경로', () => {
    expect(thumbPathOf('abc/p-k1.jpg')).toBe('abc/p-k1-thumb.jpg');
    expect(thumbPathOf('p-k1.webp')).toBe('p-k1-thumb.jpg');
  });

  it('주소: 썸네일이 없으면 원본 주소를 쓴다', () => {
    expect(photoUrls('x', null)).toEqual({ photoUrl: null, thumbUrl: null });
    expect(photoUrls('x', 'x/p-k1.jpg')).toEqual({
      photoUrl: '/api/projects/x/photo?v=p-k1',
      thumbUrl: '/api/projects/x/photo?v=p-k1&size=thumb',
    });
    expect(photoUrls('x', 'x/cover').thumbUrl).toBe('/api/projects/x/photo?v=cover');
  });

  it('버전이 맞을 때만 오래 캐시', () => {
    expect(photoCacheControl('p-k1', 'p-k1')).toContain('immutable');
    expect(photoCacheControl('p-k0', 'p-k1')).toBe('private, no-cache');
    expect(photoCacheControl(null, 'p-k1')).toBe('private, no-cache');
  });
});
