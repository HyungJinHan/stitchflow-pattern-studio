'use client';

import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { DEFAULT_PRINT, loadPrintOptions, savePrintOptions, type PrintOptions } from '@/lib/client/printOptions';

/** 인쇄 창과 설정 — 마지막에 고른 배치 · 글 · 사진을 기억한다 (범위는 늘 «모든 파츠» 에서 시작) */
export function usePrint() {
  const [options, setOptions] = useState<PrintOptions>(DEFAULT_PRINT);
  const [open, setOpen] = useState(false);
  useEffect(() => setOptions(loadPrintOptions()), []);

  const printWith = (o: PrintOptions) => {
    savePrintOptions(o);
    flushSync(() => {
      setOptions(o);
      setOpen(false);
    });
    // 브라우저 메뉴로 인쇄할 때는 다시 모든 파츠
    window.addEventListener('afterprint', () => setOptions((p) => ({ ...p, scope: 'all' })), { once: true });
    // 창이 닫히는 그림이 끝난 뒤에
    setTimeout(() => window.print(), 200);
  };

  return { options, open, setOpen, printWith };
}
