import { createTranslator } from 'next-intl';
import ko from '@/messages/ko.json';
import { DEFAULT_LOCALE, isLocale, type Locale } from './config';

/**
 * API 오류 문구 번역 — route handler 와 proxy 가 함께 쓴다 (proxy 에서는 요청 설정을 못 읽으므로 직접 만든다).
 * 언어를 늘리면 여기에도 그 언어의 json 을 넣는다.
 */
const MESSAGES: Record<Locale, typeof ko> = { ko };

export function apiTranslator(saved: string | undefined) {
  const locale = isLocale(saved) ? saved : DEFAULT_LOCALE;
  return createTranslator({ locale, messages: MESSAGES[locale], namespace: 'api' });
}

export type ApiMessageKey = Parameters<ReturnType<typeof apiTranslator>>[0];
