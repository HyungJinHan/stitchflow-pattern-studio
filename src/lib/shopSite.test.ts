import { describe, expect, it } from 'vitest';
import { DEFAULT_ICONS, ICON_GROUPS } from './shopIcons';
import { DEFAULT_FOCUS, DEFAULT_SITE, DEFAULT_TEXTS, focusAt, frameOf, galleryRatio, readShopSite, resolveHero, shopSiteSchema, sortByOrder, usedPhotoIds, type HeroPick } from './shopSite';

const A = '474f7c3f-4578-4cb5-9e27-9a8e30d2b6a7';
const B = 'd0190fba-792a-4a8e-bbb4-ebd01356944e';
const C = 'b73774a7-e9f8-4e3c-9d67-80b7e834b679';
const works = [A, B, C].map((id) => ({ id }));
const work = (id: string): HeroPick => ({ kind: 'work', id, focus: DEFAULT_FOCUS });
const ids = (r: ReturnType<typeof resolveHero<{ id: string }>>) => r.map((c) => (!c ? null : 'work' in c ? c.work.id : c.photo));

describe('readShopSite', () => {
  it('저장된 것이 없으면 기본값', () => {
    expect(readShopSite(undefined)).toEqual(DEFAULT_SITE);
    expect(shopSiteSchema.safeParse(DEFAULT_SITE).success).toBe(true);
  });
  it('한 묶음이 틀려도 나머지 글은 살린다', () => {
    const site = readShopSite({ texts: { hero: { kicker: '', title: '', lead: '' }, make: { ...DEFAULT_TEXTS.make, title: '바꾼 제목' } } });
    expect(site.texts.hero).toEqual(DEFAULT_TEXTS.hero);
    expect(site.texts.make.title).toBe('바꾼 제목');
  });
});

describe('만드는 것 아이콘', () => {
  const make = (icons: unknown[]) => ({ texts: { make: { title: '제목', items: icons.map((icon, i) => ({ title: `칸 ${i}`, text: '', ...(icon === undefined ? {} : { icon }) })) } } });
  it('예전에 저장한 설정(아이콘 없음)은 글을 살리고 처음 그림으로', () => {
    const { items } = readShopSite(make(Array(6).fill(undefined))).texts.make;
    expect(items.map((x) => x.icon)).toEqual(DEFAULT_ICONS);
    expect(items[2].title).toBe('칸 2');
  });
  it('고른 그림 · 올린 그림은 그대로, 모르는 값은 그 칸의 처음 그림', () => {
    const own = 'data:image/png;base64,iVBORw0KGgo=';
    const { items } = readShopSite(make(['pet', own, 'nope', 'data:image/svg+xml;base64,AAAA', `${own}") url(x`, 3])).texts.make;
    expect(items.map((x) => x.icon)).toEqual(['pet', own, 'hat', 'doll', 'keyring', 'home']);
  });
  it('아이콘 id 는 겹치지 않고, 처음 그림은 모두 목록에 있다', () => {
    const ids = ICON_GROUPS.flatMap((g) => g.icons.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(DEFAULT_ICONS.every((i) => ids.includes(i))).toBe(true);
  });
});

describe('카테고리', () => {
  it('예전에 저장한 설정(카테고리 없음)은 기본 카테고리로', () => {
    const { kinds: _k, workKinds: _w, ...old } = DEFAULT_SITE;
    expect(readShopSite(old).kinds).toEqual(DEFAULT_SITE.kinds);
  });
  it('모두 지웠으면 빈 채로 두고, 없는 카테고리를 가리키는 분류는 버린다', () => {
    expect(readShopSite({ kinds: [], workKinds: { [A]: 'c-doll' } })).toMatchObject({ kinds: [], workKinds: {} });
    const site = readShopSite({ kinds: [{ id: 'c-doll', name: '인형' }], workKinds: { [A]: 'c-doll', [B]: 'c-gone' } });
    expect(site.workKinds).toEqual({ [A]: 'c-doll' });
  });
});

describe('shopSiteSchema', () => {
  const photo = (n: number) => ({ id: `g-abcde${n}f`, caption: '', focus: DEFAULT_FOCUS });
  it('공방 소개 사진은 6장까지, 같은 사진은 한 번만', () => {
    const with_ = (gallery: unknown[]) => shopSiteSchema.safeParse({ ...DEFAULT_SITE, gallery }).success;
    expect(with_([1, 2, 3, 4, 5, 6].map(photo))).toBe(true);
    expect(with_([1, 2, 3, 4, 5, 6, 7].map(photo))).toBe(false);
    expect(with_([photo(1), photo(1)])).toBe(false);
    expect(with_([{ ...photo(1), id: '../users' }])).toBe(false);
  });
});

describe('resolveHero', () => {
  it('고르지 않으면 공개 작품 앞에서부터', () => expect(ids(resolveHero([null, null, null], works))).toEqual([A, B, C]));
  it('고른 작품은 자동 칸에서 건너뛴다', () => expect(ids(resolveHero([null, work(A), null], works))).toEqual([B, A, C]));
  it('숨긴 작품을 골라 두었으면 자동으로', () => expect(ids(resolveHero([work(C), null, null], works.slice(0, 2)))).toEqual([A, B, null]));
  it('올린 사진', () => {
    const hero: HeroPick[] = [{ kind: 'photo', id: 'g-abcdef', focus: DEFAULT_FOCUS }, null, null];
    expect(ids(resolveHero(hero, works))).toEqual(['g-abcdef', A, B]);
    expect([...usedPhotoIds({ hero, gallery: [] })]).toEqual(['g-abcdef']);
  });
});

describe('sortByOrder', () => {
  it('정한 순서대로, 새로 켠 작품은 맨 앞', () => expect(sortByOrder(works, [C, A]).map((w) => w.id)).toEqual([B, C, A]));
  it('정한 순서가 없으면 그대로', () => expect(sortByOrder(works, [])).toEqual(works));
});

describe('보일 부분 틀', () => {
  it('틀 자리 ↔ 저장 값이 서로 맞는다', () => {
    const f = focusAt(60, 40, 1.4, 4 / 3, 0.71);
    const fr = frameOf(f, 4 / 3, 0.71);
    expect(fr.cx).toBeCloseTo(60, 1);
    expect(fr.cy).toBeCloseTo(40, 1);
    expect((fr.w * (4 / 3)) / fr.h).toBeCloseTo(0.71, 5);
  });
  it('가운데 가까이에서 붙고, 사진 밖으로는 못 나간다', () => {
    expect(focusAt(51.5, 48.5, 1.4, 1, 1)).toEqual({ x: 50, y: 50, z: 1.4 });
    expect(focusAt(500, -500, 1.4, 1, 1)).toEqual({ x: 100, y: 0, z: 1.4 });
  });
  it('장수마다 모든 칸의 모양이 있다', () => {
    for (let n = 1; n <= 6; n++) for (let i = 0; i < n; i++) expect(galleryRatio(n, i).phone).toBeGreaterThan(0.5);
  });
});
