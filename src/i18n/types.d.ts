import type messages from '../messages/ko.json';
import type { Locale } from './config';

// t('…') 키를 ko.json 기준으로 검사한다 — 없는 키는 타입 오류
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
