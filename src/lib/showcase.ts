import type { ProjectData } from '@/lib/crochet/types';
import { photoVersion } from '@/lib/photo';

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

export const SHOWCASE_INTRO_MAX = 40;

/** 공방 사이트 작품 한 개 — 사진 · 이름 · 짧은 소개만 (도안은 나가지 않는다) */
export interface ShowcaseItem {
  id: string;
  title: string;
  intro: string;
  /** 사진 주소 버전 (?v=) */
  version: string;
  updatedAt: string;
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
  return { id: r.id, title: r.title, intro: s.intro, version: photoVersion(r.photo), updatedAt: r.updatedAt };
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
