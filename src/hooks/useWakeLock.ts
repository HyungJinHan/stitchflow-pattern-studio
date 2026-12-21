'use client';

import { useEffect, useState } from 'react';

type Sentinel = { released: boolean; release: () => Promise<void>; addEventListener: (t: 'release', f: () => void) => void };
type WakeNav = Navigator & { wakeLock?: { request: (type: 'screen') => Promise<Sentinel> } };

/**
 * 켜 있는 동안 화면이 저절로 꺼지지 않게 한다 (뜨는 중 모드).
 * 다른 앱에 갔다 오면 브라우저가 풀어 버리므로 돌아올 때 다시 잡는다.
 * 돌려주는 값: 지금 화면을 켜 두고 있는지 (못 쓰는 브라우저면 늘 false)
 */
export function useWakeLock(active: boolean): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const wl = typeof navigator !== 'undefined' ? (navigator as WakeNav).wakeLock : undefined;
    if (!active || !wl) return;
    let sentinel: Sentinel | null = null;
    let gone = false;
    const take = async () => {
      if (document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return;
      try {
        sentinel = await wl.request('screen');
        if (gone) return void sentinel.release().catch(() => {});
        setHeld(true);
        sentinel.addEventListener('release', () => !gone && setHeld(false));
      } catch {
        setHeld(false);
      }
    };
    void take();
    document.addEventListener('visibilitychange', take);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', take);
      sentinel?.release().catch(() => {});
      setHeld(false);
    };
  }, [active]);
  return held;
}
