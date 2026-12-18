'use client';

import { useCallback, useEffect, useState } from 'react';
import { readStored, writeStored } from '@/lib/client/storage';

/**
 * 이 기기에 기억하는 보기 설정 (글자 · 기호 보기, 빼뜨기 표시, 펼친 묶음 등) 공통 훅.
 * 처음에는 initial 로 그리고(서버 그림과 같게), 화면이 뜬 뒤 저장된 값을 읽어 바꾼다.
 * parse 가 undefined 를 돌려주면(없음 · 깨짐 · 모르는 값) initial 그대로 둔다.
 */
export function useStoredState<T>(key: string, initial: T, parse: (raw: string) => T | undefined, format: (v: T) => string = String) {
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    const raw = readStored(key);
    if (raw == null) return;
    const v = parse(raw);
    if (v !== undefined) setValue(v);
    // key · parse 는 처음 한 번만 본다
  }, []);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        writeStored(key, format(v));
        return v;
      });
    },
    [key, format],
  );

  return [value, set] as const;
}

/** JSON 으로 저장한 값을 읽는다. 깨졌으면 undefined */
export function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
