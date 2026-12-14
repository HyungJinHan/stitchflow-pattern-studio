'use client';

import { useSyncExternalStore } from 'react';
import { isMac } from '@/lib/client/shortcuts';

const subscribe = () => () => undefined;

/** 맥이면 true — 단축키를 ⌘ · ⌥ 로 보여 줄 때 (서버에서 그릴 땐 윈도우 표기) */
export function useIsMac(): boolean {
  return useSyncExternalStore(subscribe, () => isMac(navigator.platform), () => false);
}
