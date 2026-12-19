import { nameConflict } from '@/lib/crochet/custom';
import type { CustomSymbol } from '@/lib/crochet/types';

/** 이름 · 짧은 이름이 앱 기호나 다른 내 기호와 겹치면 겹친 이름 */
export function checkSymbolNames(symbol: CustomSymbol, list: CustomSymbol[]): string | null {
  for (const word of [symbol.short, symbol.name]) {
    if (nameConflict(word, symbol.id, list)) return word;
  }
  return null;
}
