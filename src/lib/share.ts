import type { ProjectData } from '@/lib/crochet/types';

/**
 * 수강생에게 보내는 보기 전용 링크 — 작품마다 여러 개 (받는 사람마다 하나).
 * 공방 사이트 설정(showcase)처럼 도안 데이터(jsonb) 안 shares 키에 함께 저장하지만,
 * 작품을 불러올 때는 떼어 내고 링크 전용 API 로만 보고 바꾼다 (DB 표를 새로 만들지 않는다).
 */
export interface ShareLink {
  /** 주소에 들어가는 열쇠 (/v/열쇠) — 다시 만들면 바뀐다 */
  token: string;
  /** 받는 사람 이름 — 워터마크에 들어간다 */
  name: string;
  /** 끄면 링크가 바로 막힌다 */
  on: boolean;
  /** 작품 정보(실 · 바늘 · 게이지)도 보여 줄지 */
  info: boolean;
  createdAt: string;
}

export const SHARE_NAME_MAX = 20;
export const SHARE_MAX = 30;

type Stored = ProjectData & { shares?: ShareLink[] };

/** 저장된 data 에서 링크 목록을 떼어 낸다 */
export function splitShares(raw: ProjectData): { data: ProjectData; shares: ShareLink[] } {
  const { shares, ...data } = raw as Stored;
  return { data, shares: shares ?? [] };
}

/** 도안을 저장할 때 예전 링크 목록을 그대로 붙여 둔다 */
export function keepShares(data: ProjectData, shares: ShareLink[]): ProjectData {
  return shares.length ? ({ ...data, shares } as Stored) : data;
}

const ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** 짐작하기 어려운 열쇠 (57가지 글자 14자리 ≈ 81비트) */
export function newShareToken(): string {
  const bytes = new Uint8Array(14);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

export const isShareToken = (s: string) => /^[a-zA-Z0-9]{10,32}$/.test(s);

/** 링크로 보여 줄 도안 — 링크 목록 · 공방 설정은 빼고, 꺼 두었으면 작품 정보도 뺀다 */
export function shareView(raw: ProjectData, link: ShareLink): ProjectData {
  const { shares: _s, showcase: _c, ...data } = raw as Stored & { showcase?: unknown };
  void _s;
  void _c;
  if (!link.info) delete (data as { info?: unknown }).info;
  return data;
}

/** 워터마크 글 «모니크 공방 · 이름 · 12/21» */
export function watermarkText(workshop: string, link: Pick<ShareLink, 'name' | 'createdAt'>): string {
  const d = new Date(link.createdAt);
  const date = Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1}/${d.getDate()}`;
  return [workshop, link.name.trim(), date].filter(Boolean).join(' · ');
}

/** 목록 카드에 보일 링크 수 — 링크가 하나도 없으면 undefined */
export function shareCount(raw: ProjectData): { on: number; total: number } | undefined {
  const { shares } = splitShares(raw);
  if (!shares.length) return undefined;
  return { on: shares.filter((l) => l.on).length, total: shares.length };
}
