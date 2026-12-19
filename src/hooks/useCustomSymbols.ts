'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { api, type SymbolLibrary } from '@/lib/client/api';
import { setCustomLibrary } from '@/lib/crochet/custom';
import { symbolsVersion } from '@/lib/crochet/stitches';
import type { CustomSymbol } from '@/lib/crochet/types';

// 내 기호 목록 — 앱 전체에서 하나만 불러 기호 표에 등록하고, 바뀌면 쓰는 화면을 다시 그린다

interface State extends SymbolLibrary {
  loaded: boolean;
  /** 등록 차례 (파서 · 도식 계산을 다시 하게 useMemo 의존값으로 쓴다) */
  version: number;
}

let state: State = { symbols: [], usage: {}, setup: true, loaded: false, version: symbolsVersion() };
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

function set(next: Partial<State>) {
  state = { ...state, ...next };
  if (next.symbols) {
    setCustomLibrary(next.symbols);
    state = { ...state, version: symbolsVersion() };
  }
  listeners.forEach((l) => l());
}

function load(force = false): Promise<void> {
  if (loading && !force) return loading;
  loading = api
    .listSymbols()
    .then((lib) => set({ ...lib, loaded: true }))
    .catch(() => set({ loaded: true }));
  return loading;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => state;

export function useCustomSymbols() {
  const s = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => {
    void load();
  }, []);

  /** 만들기 · 고치기 (새 id 면 만들기) */
  const save = useCallback(async (symbol: CustomSymbol): Promise<CustomSymbol> => {
    const exists = state.symbols.some((x) => x.id === symbol.id);
    const saved = exists ? await api.updateSymbol(symbol) : await api.createSymbol(symbol);
    set({ symbols: exists ? state.symbols.map((x) => (x.id === saved.id ? saved : x)) : [...state.symbols, saved] });
    return saved;
  }, []);

  const remove = useCallback(async (id: string) => {
    await api.deleteSymbol(id);
    set({ symbols: state.symbols.filter((x) => x.id !== id) });
  }, []);

  /** 쓰는 작품 수를 다시 센다 (작품을 저장한 뒤) */
  const refresh = useCallback(() => load(true), []);

  return { ...s, save, remove, refresh };
}

/** 작품을 저장한 뒤 쓰는 작품 수를 다시 센다 */
export function reloadSymbols(): Promise<void> {
  return load(true);
}

/** 작품을 연 뒤 그 작품의 복사본을 등록했을 때 다시 그리게 알린다 */
export function bumpSymbols(): void {
  set({ version: symbolsVersion() });
}
