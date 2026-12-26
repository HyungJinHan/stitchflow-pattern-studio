import type { ProjectData } from '@/lib/crochet/types';
import { photoVersion } from '@/lib/photo';
import { parseLooseDate } from './workDate';

/**
 * 공방 사이트(monique.co.kr)에 보이기 — 작품마다 켜고 끈다.
 * 도안 데이터(jsonb) 안 showcase 키에 함께 저장하지만, 화면에는 data 밖(Project.showcase)으로 꺼내 준다.
 * 도안 저장(PUT)은 이 값을 건드리지 않는다 — 스위치 전용 API 로만 바꾼다.
 */
export interface Showcase {
  on: boolean;
  /** 작품 이름 아래 짧은 소개 (비워도 된다) */
  intro: string;
}

/** 작품 이름 길이 */
export const WORK_TITLE_MAX = 100;
export const SHOWCASE_INTRO_MAX = 40;

/** 공방 사이트 작품 한 개 — 사진 · 이름 · 짧은 소개만 (도안은 나가지 않는다) */
export interface ShowcaseItem {
  id: string;
  title: string;
  intro: string;
  /** 사진 주소 버전 (?v=) */
  version: string;
  updatedAt: string;
  /** 작품 정보 「다 뜬 날」 (적은 그대로, 안 적었으면 없음) */
  finished?: string;
}

type Stored = ProjectData & { showcase?: Showcase };

/** 저장된 data 에서 showcase 를 떼어 낸다 */
export function splitShowcase(raw: ProjectData): { data: ProjectData; showcase: Showcase | null } {
  const { showcase, ...data } = raw as Stored;
  return { data, showcase: showcase ?? null };
}

/** 도안을 저장할 때 예전 showcase 를 그대로 붙여 둔다 */
export function keepShowcase(data: ProjectData, showcase: Showcase | null): ProjectData {
  return showcase ? ({ ...data, showcase } as Stored) : data;
}

/** 공방 사이트에 나갈 작품인가 — 켰고, 완성 사진이 있어야 한다 */
export function toShowcaseItem(r: { id: string; title: string; data: ProjectData; photo: string | null; updatedAt: string }): ShowcaseItem | null {
  const s = (r.data as Stored).showcase;
  if (!s?.on || !r.photo) return null;
  return { id: r.id, title: r.title, intro: s.intro, version: photoVersion(r.photo), updatedAt: r.updatedAt, ...(r.data.info?.finished ? { finished: r.data.info.finished } : {}) };
}

/** 공방 관리 «공개 작품» 한 칸 — 완성 사진이 있는 작품 모두 (보이기를 껐어도) */
export interface ShopWork extends ShowcaseItem {
  on: boolean;
}

export function toShopWork(r: { id: string; title: string; data: ProjectData; photo: string | null; updatedAt: string }): ShopWork | null {
  if (!r.photo) return null;
  const s = (r.data as Stored).showcase;
  return {
    id: r.id,
    title: r.title,
    intro: s?.intro ?? '',
    on: !!s?.on,
    version: photoVersion(r.photo),
    updatedAt: r.updatedAt,
    ...(r.data.info?.finished ? { finished: r.data.info.finished } : {}),
  };
}

/** 공방 사이트용 사진 주소 (로그인 없이 열린다) */
export function shopPhotoUrl(item: Pick<ShowcaseItem, 'id' | 'version'>, size: 'full' | 'thumb' = 'thumb'): string {
  const v = encodeURIComponent(item.version);
  return `/api/shop/${item.id}/photo?v=${v}${size === 'thumb' ? '&size=thumb' : ''}`;
}

const APP1 = 0xe1;
const APP13 = 0xed;

/**
 * JPEG 에서 사진 속 정보(EXIF · XMP · IPTC — 촬영 위치 GPS 포함)를 지운다.
 * APP1 · APP13 조각만 빼고 나머지(색 정보 APP2 등)는 그대로 둔다. JPEG 가 아니면 그대로 돌려준다.
 */
export function stripJpegMeta(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  const out: Uint8Array[] = [bytes.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return bytes; // 형식이 이상하면 손대지 않는다
    const marker = bytes[i + 1];
    if (marker === 0xda) break; // 사진 본문 시작 — 여기부터는 그대로
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (len < 2 || i + 2 + len > bytes.length) return bytes;
    if (marker !== APP1 && marker !== APP13) out.push(bytes.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  out.push(bytes.subarray(i));
  const total = out.reduce((n, b) => n + b.length, 0);
  const merged = new Uint8Array(total);
  let at = 0;
  for (const b of out) {
    merged.set(b, at);
    at += b.length;
  }
  return merged;
}

/** 작품 주소 앞 번호 — 작품 id 앞 8자리 (이름을 고쳐도 이 번호로 같은 작품을 찾는다) */
export const workKey = (id: string) => id.slice(0, 8);

/** 작품 이름을 주소 뒤 글로 — 한글 · 영문 · 숫자만 남기고 띄어쓰기는 «-» («곰돌이 인형 (S)» → «곰돌이-인형-s») */
export function workSlug(title: string): string {
  const s = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return s.slice(0, 60) || 'work';
}

/** 공방 사이트의 작품 한 장 주소 «/works/ab12cd34/곰돌이-인형» */
export const workPath = (item: Pick<ShowcaseItem, 'id' | 'title'>) => `/works/${workKey(item.id)}/${workSlug(item.title)}`;

/** 작품 이름표의 해 — 「다 뜬 날」을 적었으면 그 해, 없거나 못 읽으면 마지막으로 저장한 해 */
export function workYear(item: Pick<ShowcaseItem, 'finished' | 'updatedAt'>): number {
  const iso = parseLooseDate(item.finished);
  return iso ? Number(iso.slice(0, 4)) : new Date(item.updatedAt).getFullYear();
}
