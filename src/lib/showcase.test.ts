import { describe, expect, it } from 'vitest';
import type { ProjectData } from '@/lib/crochet/types';
import { keepShowcase, shopPhotoUrl, splitShowcase, stripJpegMeta, toShowcaseItem } from './showcase';

const data: ProjectData = { parts: [], activePartId: 'a' };

describe('showcase', () => {
  it('저장된 data 에서 showcase 를 떼고, 도안 저장 때 다시 붙인다', () => {
    const stored = keepShowcase(data, { on: true, intro: '가방' });
    expect(splitShowcase(stored)).toEqual({ data, showcase: { on: true, intro: '가방' } });
    expect(splitShowcase(data).showcase).toBeNull();
    expect(keepShowcase(data, null)).toBe(data);
  });

  it('켰고 사진이 있는 작품만 공방 사이트에 나간다', () => {
    const row = { id: 'x', title: '여름 가방', photo: 'x/p-abc.jpg', updatedAt: 't' };
    expect(toShowcaseItem({ ...row, data: keepShowcase(data, { on: true, intro: '소개' }) })).toEqual({
      id: 'x',
      title: '여름 가방',
      intro: '소개',
      version: 'p-abc',
      updatedAt: 't',
    });
    expect(toShowcaseItem({ ...row, data: keepShowcase(data, { on: false, intro: '' }) })).toBeNull();
    expect(toShowcaseItem({ ...row, photo: null, data: keepShowcase(data, { on: true, intro: '' }) })).toBeNull();
    expect(toShowcaseItem({ ...row, data })).toBeNull();
  });

  it('사진 주소', () => {
    expect(shopPhotoUrl({ id: 'x', version: 'p-1' })).toBe('/api/shop/x/photo?v=p-1&size=thumb');
    expect(shopPhotoUrl({ id: 'x', version: 'p-1' }, 'full')).toBe('/api/shop/x/photo?v=p-1');
  });

  it('JPEG 에서 EXIF(APP1) · IPTC(APP13) 만 지운다', () => {
    const seg = (marker: number, body: number[]) => [0xff, marker, 0, body.length + 2, ...body];
    const jpeg = Uint8Array.from([
      0xff, 0xd8,
      ...seg(0xe0, [1, 2]), // APP0 (JFIF) 남김
      ...seg(0xe1, [9, 9, 9]), // APP1 (EXIF · GPS) 지움
      ...seg(0xe2, [3]), // APP2 (색 정보) 남김
      ...seg(0xed, [8]), // APP13 (IPTC) 지움
      0xff, 0xda, 0, 2, 7, 7, 0xff, 0xd9, // 사진 본문
    ]);
    expect([...stripJpegMeta(jpeg)]).toEqual([0xff, 0xd8, ...seg(0xe0, [1, 2]), ...seg(0xe2, [3]), 0xff, 0xda, 0, 2, 7, 7, 0xff, 0xd9]);
  });

  it('JPEG 가 아니거나 형식이 깨졌으면 그대로', () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47]);
    expect(stripJpegMeta(png)).toBe(png);
    const broken = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0, 99, 1]);
    expect(stripJpegMeta(broken)).toBe(broken);
  });
});
