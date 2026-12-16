/**
 * 다국어 설정 — 지금은 한국어 하나. 언어를 늘릴 때:
 *  1. src/messages/<언어>.json 을 ko.json 과 같은 키로 만든다
 *  2. 아래 LOCALES 에 넣는다
 *  3. 언어 고르기 UI 에서 LOCALE_COOKIE 쿠키를 바꾸고 새로고침 (주소는 그대로)
 */
export const LOCALES = ['ko'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ko';
/** 고른 언어를 담는 쿠키 (없으면 기본 언어) */
export const LOCALE_COOKIE = 'stitchflow-locale';

export const isLocale = (v: unknown): v is Locale => typeof v === 'string' && (LOCALES as readonly string[]).includes(v);
