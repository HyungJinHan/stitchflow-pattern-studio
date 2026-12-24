import { z } from 'zod';
import { SHOP } from './site';

/**
 * 공방 사이트(monique.co.kr) 설정 — 관리 페이지(/shop/admin)에서 고치는 것.
 * 공방 사진(첫 화면 아래 사진 칸) · 글 · 공개 작품 순서. DB 의 shop_site 표에 한 줄로 저장한다(마이그레이션 0004).
 * 저장된 값이 없거나 표가 아직 없으면 아래 기본 글로 그린다 — 지금 공방 사이트 글 그대로.
 */

/** 첫 화면 아래 사진 칸에 올릴 수 있는 사진 수 */
export const GALLERY_MAX = 6;
export const CAPTION_MAX = 40;
const TEXT_MAX = 300;

/** 낮 · 밤 문구 — 밤을 비우면 밤에도 낮 문구를 보인다 */
export interface DayNight {
  day: string;
  night: string;
}

export interface TextItem {
  title: string;
  text: string;
}

export interface ShopTexts {
  hero: { kicker: string; title: string; lead: string };
  /** 첫 화면 아래 사진 칸 (사진을 올렸을 때만 보인다) */
  gallery: { kicker: string; title: string; lead: string };
  story: { title: DayNight; body: DayNight };
  make: { title: string; items: TextItem[] };
  klass: { title: DayNight; lead: DayNight; steps: TextItem[] };
  visit: { note: DayNight };
}

/**
 * 칸에 맞춰 자를 때 보일 곳 — x · y 는 CSS object-position (0~100 %), z 는 확대(1 = 그대로).
 * 크게 보기에서는 쓰지 않는다(사진 전체).
 */
export interface Focus {
  x: number;
  y: number;
  z: number;
}

export interface GalleryPhoto {
  /** 저장소의 사진 이름 «g-…» — 주소 버전도 겸한다(사진을 바꾸면 이름이 바뀐다) */
  id: string;
  caption: string;
  focus: Focus;
}

export interface ShopSite {
  texts: ShopTexts;
  gallery: GalleryPhoto[];
  /** 공개 작품을 보일 순서 (작품 id). 없는 작품은 맨 뒤에 최근 고친 순 */
  workOrder: string[];
}

export const DEFAULT_FOCUS: Focus = { x: 50, y: 50, z: 1 };

export const DEFAULT_TEXTS: ShopTexts = {
  hero: {
    kicker: '코바늘 손뜨개 공방',
    title: '한 코씩 떠서\n오래 쓰는 물건을\n만들어요',
    lead: '가방, 담요, 인형처럼 오래 곁에 두는 것들을 코바늘로 떠요. 새로 뜬 작품은 인스타그램에서 가장 먼저 보여 드려요.',
  },
  gallery: {
    kicker: '공방 소개',
    title: `${SHOP.name}를 소개해요`,
    lead: '작은 공방과 그 안에서 뜬 작품들이에요',
  },
  story: {
    title: { day: '실 한 타래에서 시작해요', night: '불을 켜고, 한 단 더' },
    body: {
      day: `${SHOP.name}는 코바늘로 생활 소품을 뜨는 작은 공방이에요. 실을 고르고, 도안을 정리하고, 한 단씩 떠 올리는 과정을 좋아해요.`,
      night: `${SHOP.name}는 코바늘로 생활 소품을 뜨는 작은 공방이에요. 실을 고르고, 도안을 정리하고, 한 단씩 떠 올리는 과정을 좋아해요. 하루를 마치면 스탠드를 켜고 한 단씩 더 이어 떠요.`,
    },
  },
  make: {
    title: '매일 손이 가는 것들을 떠요',
    items: [
      { title: '가방', text: '네트백 · 숄더백 · 토트백. 장보기와 산책에 가볍게 들어요.' },
      { title: '담요 · 쿠션', text: '조개무늬 · 지그재그 담요와 그래니 스퀘어 쿠션이에요.' },
      { title: '모자', text: '햇볕 가리는 버킷햇과 끈 달린 보닛이에요.' },
      { title: '인형', text: '토끼 · 곰처럼 손바닥만 한 인형이에요. 선물로도 좋아요.' },
      { title: '키링 · 작은 장식', text: '가방에 다는 꽃 · 동물 키링과 머리핀이에요.' },
      { title: '수세미 · 생활 소품', text: '매일 쓰는 주방 수세미와 컵받침, 머리끈이에요.' },
    ],
  },
  klass: {
    title: { day: '편한 날, 함께 떠요', night: '내일, 함께 떠요' },
    lead: {
      day: '수업은 시간을 정해 두지 않아요. 메시지로 편한 날을 맞춰서 공방에서 함께 떠요.',
      night: '늦은 밤에 남긴 메시지도 괜찮아요. 아침에 확인하고 편한 날을 맞춰 드릴게요.',
    },
    steps: [
      { title: '메시지로 문의', text: '인스타그램 메시지로 뜨고 싶은 것과 편한 날을 알려 주세요.' },
      { title: '날짜 맞추기', text: '공방 일정과 맞춰 수업 날을 정해요.' },
      { title: '공방에서 함께 뜨기', text: '처음 코바늘을 잡는 분도 괜찮아요. 한 코씩 천천히 알려 드려요.' },
    ],
  },
  visit: {
    note: {
      day: '자리를 비울 때가 있어요. 들르시기 전에 인스타그램 메시지로 먼저 알려 주세요.',
      night: '공방 불은 꺼졌지만 메시지는 늘 열려 있어요. 아침에 확인하고 답장할게요.',
    },
  },
};

export const DEFAULT_SITE: ShopSite = { texts: DEFAULT_TEXTS, gallery: [], workOrder: [] };

/** 공방 사진 이름 — 서버가 만든다 */
export const GALLERY_ID = /^g-[a-z0-9]{6,24}$/;

const text = (max = TEXT_MAX) => z.string().max(max).transform((s) => s.trim());
const needed = (max = TEXT_MAX) => z.string().trim().min(1).max(max);
const dayNight = z.object({ day: needed(), night: text() });
const item = z.object({ title: needed(60), text: text() });

export const shopTextsSchema = z.object({
  hero: z.object({ kicker: needed(60), title: needed(120), lead: text() }),
  gallery: z.object({ kicker: needed(60), title: needed(80), lead: text(120) }),
  story: z.object({ title: dayNight, body: dayNight }),
  make: z.object({ title: needed(80), items: z.array(item).length(DEFAULT_TEXTS.make.items.length) }),
  klass: z.object({ title: dayNight, lead: dayNight, steps: z.array(item).length(DEFAULT_TEXTS.klass.steps.length) }),
  visit: z.object({ note: dayNight }),
});

export const focusSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  z: z.number().min(1).max(3),
});

export const shopSiteSchema = z.object({
  texts: shopTextsSchema,
  gallery: z
    .array(z.object({ id: z.string().regex(GALLERY_ID), caption: text(CAPTION_MAX), focus: focusSchema }))
    .max(GALLERY_MAX)
    .refine((g) => new Set(g.map((p) => p.id)).size === g.length, '같은 사진이 두 번 들어 있어요'),
  workOrder: z.array(z.string().uuid()).max(500),
});

/**
 * 저장된 값(오래된 값 · 일부만 있는 값 포함)을 화면에 쓸 설정으로 — 모자라거나 틀린 칸은 기본값.
 * 한 묶음(첫 화면 · 공방 이야기 …)씩 따로 본다: 한 곳이 틀려도 나머지 글은 살린다.
 */
export function readShopSite(raw: unknown): ShopSite {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const t = (r.texts && typeof r.texts === 'object' ? r.texts : {}) as Record<string, unknown>;
  const pick = <K extends keyof ShopTexts>(key: K): ShopTexts[K] => {
    const ok = shopTextsSchema.shape[key].safeParse(t[key]);
    return ok.success ? (ok.data as ShopTexts[K]) : DEFAULT_TEXTS[key];
  };
  const gallery = shopSiteSchema.shape.gallery.safeParse(r.gallery);
  const workOrder = shopSiteSchema.shape.workOrder.safeParse(r.workOrder);
  return {
    texts: { hero: pick('hero'), gallery: pick('gallery'), story: pick('story'), make: pick('make'), klass: pick('klass'), visit: pick('visit') },
    gallery: gallery.success ? gallery.data : [],
    workOrder: workOrder.success ? workOrder.data : [],
  };
}

/** 공개 작품을 정해 둔 순서로 — 순서에 없는 작품은 뒤에 원래 순서(최근 고친 순) 그대로 */
export function sortByOrder<T extends { id: string }>(items: T[], order: string[]): T[] {
  const at = new Map(order.map((id, i) => [id, i]));
  return items
    .map((x, i) => ({ x, i, o: at.get(x.id) ?? order.length + i }))
    .sort((a, b) => a.o - b.o)
    .map((v) => v.x);
}

/** 공방 사진 주소 (로그인 없이 열린다) */
export const galleryPhotoUrl = (id: string, size: 'full' | 'thumb' = 'full') => `/api/shop/gallery/${id}${size === 'thumb' ? '?size=thumb' : ''}`;

/** 칸 안 사진 모양 — 보일 곳 · 확대 */
export function focusStyle(f: Focus): { objectPosition: string; transform?: string; transformOrigin?: string } {
  const pos = `${f.x}% ${f.y}%`;
  return f.z > 1.001 ? { objectPosition: pos, transform: `scale(${f.z})`, transformOrigin: pos } : { objectPosition: pos };
}

/** 밤 문구 (비웠으면 낮 문구) */
export const nightOf = (v: DayNight) => v.night || v.day;
