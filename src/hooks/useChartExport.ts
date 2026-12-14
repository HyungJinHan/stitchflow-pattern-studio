'use client';

import { useState, type RefObject } from 'react';
import { exportPdf, exportPng, exportSvg, safeFileName, type ExportMeta } from '@/lib/client/exportChart';

export type ExportKind = 'png' | 'pdf' | 'svg';

/** 도안 SVG 를 PNG · PDF · SVG 파일로 내려받는다 */
export function useChartExport(svgRef: RefObject<SVGSVGElement | null>, show: (msg: string) => void) {
  const [exporting, setExporting] = useState(false);

  const exportChart = async (kind: ExportKind, meta: ExportMeta, name: string) => {
    const svg = svgRef.current;
    if (!svg) return;
    const filename = safeFileName(name);
    setExporting(true);
    try {
      if (kind === 'png') await exportPng(svg, meta, filename);
      else if (kind === 'pdf') await exportPdf(svg, meta, filename);
      else exportSvg(svg, filename);
      show(`${kind.toUpperCase()} 로 저장했습니다.`);
    } catch (e) {
      show(e instanceof Error ? e.message : '저장하지 못했습니다.');
    } finally {
      setExporting(false);
    }
  };

  return { exporting, exportChart };
}
