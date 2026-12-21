import { describe, expect, it } from 'vitest';
import type { ProjectData } from '@/lib/crochet/types';
import { isShareToken, keepShares, newShareToken, shareView, splitShares, watermarkText, type ShareLink } from './share';

const data = { parts: [] } as unknown as ProjectData;
const link: ShareLink = { token: 'abcDEF234567', name: '민지', on: true, info: false, createdAt: '2026-12-21T03:00:00Z' };

describe('보기 전용 링크', () => {
  it('도안 저장 때 링크 목록을 떼었다 붙인다', () => {
    const stored = keepShares(data, [link]);
    expect(splitShares(stored)).toEqual({ data, shares: [link] });
    expect(splitShares(data).shares).toEqual([]);
    expect(keepShares(data, [])).toBe(data);
  });
  it('보여 줄 도안에는 링크 목록 · 공방 설정이 없고, 꺼 두면 작품 정보도 없다', () => {
    const raw = { ...data, shares: [link], showcase: { on: true, intro: '' }, info: { yarn: '밀크코튼' } } as unknown as ProjectData;
    const v = shareView(raw, link) as unknown as Record<string, unknown>;
    expect(v.shares).toBeUndefined();
    expect(v.showcase).toBeUndefined();
    expect(v.info).toBeUndefined();
    expect((shareView(raw, { ...link, info: true }) as unknown as Record<string, unknown>).info).toEqual({ yarn: '밀크코튼' });
  });
  it('열쇠는 길고 서로 다르다', () => {
    const a = newShareToken();
    expect(isShareToken(a)).toBe(true);
    expect(a).not.toBe(newShareToken());
    expect(isShareToken('../etc')).toBe(false);
  });
  it('워터마크 글', () => {
    expect(watermarkText('모니크 공방', link)).toMatch(/^모니크 공방 · 민지 · 12\/2[01]$/);
    expect(watermarkText('모니크 공방', { ...link, name: ' ' })).toMatch(/^모니크 공방 · 12\/2[01]$/);
  });
});
