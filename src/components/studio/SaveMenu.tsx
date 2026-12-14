'use client';

import { useState } from 'react';
import type { ExportKind } from '@/hooks/useChartExport';
import styles from './Studio.module.css';

const ITEMS: { kind: ExportKind; title: string; desc: string }[] = [
  { kind: 'png', title: 'PNG 이미지', desc: '사진처럼 보기 · 메신저로 보내기' },
  { kind: 'pdf', title: 'PDF 문서', desc: 'A4 한 장 · 인쇄용' },
  { kind: 'svg', title: 'SVG', desc: '확대해도 깨지지 않음 · 편집 프로그램용' },
];

/** «도안 저장 ▾» 메뉴 */
export function SaveMenu({ exporting, onExport }: { exporting: boolean; onExport: (kind: ExportKind) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.menuWrap}>
      <button className="btn btn-sm" onClick={() => setOpen((m) => !m)} aria-expanded={open} disabled={exporting}>
        {exporting ? '저장 중…' : '도안 저장 ▾'}
      </button>
      {open && (
        <div className={`${styles.menu} ${styles.saveMenu}`} onMouseLeave={() => setOpen(false)}>
          {ITEMS.map((it) => (
            <button
              key={it.kind}
              className={styles.saveItem}
              onClick={() => {
                setOpen(false);
                onExport(it.kind);
              }}
            >
              <b>{it.title}</b>
              <small>{it.desc}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
