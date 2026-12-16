'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useOnline } from '@/hooks/useOnline';
import styles from './OfflineBanner.module.css';

const BACK_MS = 3000;

/**
 * 인터넷이 끊기면 화면 위에 띠를 띄운다 — 끊긴 실 그림 + 안내.
 * 다시 연결되면 «다시 연결됐어요» 를 잠깐 보여주고 사라진다.
 */
export function OfflineBanner() {
  const online = useOnline();
  const t = useTranslations('offline');
  const [back, setBack] = useState(false);
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      setBack(false);
      return;
    }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    setBack(true);
    const t = setTimeout(() => setBack(false), BACK_MS);
    return () => clearTimeout(t);
  }, [online]);

  if (online && !back) return null;

  return (
    <div className={`${styles.banner} ${online ? styles.back : styles.off}`} role="status" aria-live="polite">
      <svg width="34" height="16" viewBox="0 0 34 16" aria-hidden className={styles.yarn}>
        {online ? (
          <path d="M2 8 C 8 1, 12 15, 17 8 S 26 1, 32 8" />
        ) : (
          <>
            <path d="M2 8 C 6 2, 10 14, 13 8" />
            <path d="M21 8 C 24 2, 28 14, 32 8" />
            <path className={styles.cut} d="M15.5 3 L 18.5 13" />
          </>
        )}
      </svg>
      {online ? (
        <span>{t('back')}</span>
      ) : (
        <span>{t.rich('off', { b: (c) => <b>{c}</b> })}</span>
      )}
    </div>
  );
}
