'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { pageNumbers } from '@/lib/paging';

/** 쪽 번호 줄 — 모양은 쓰는 화면의 CSS 가 정한다 (단추 · 지금 쪽은 aria-current). 한 쪽이면 아무것도 안 보인다 */
export function Pager({ page, pages, onPage, className, note, labels }: { page: number; pages: number; onPage: (page: number) => void; className: string; note: string; labels: { nav: string; prev: string; next: string; page: (n: number) => string } }) {
  if (pages <= 1) return null;
  return (
    <nav className={className} aria-label={labels.nav}>
      <div>
        <button type="button" aria-label={labels.prev} disabled={page === 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={16} aria-hidden />
        </button>
        {pageNumbers(page, pages).map((n, i) =>
          n === null ? (
            <span key={`gap${i}`} aria-hidden>
              …
            </span>
          ) : (
            <button key={n} type="button" aria-label={labels.page(n)} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>
              {n}
            </button>
          ),
        )}
        <button type="button" aria-label={labels.next} disabled={page === pages} onClick={() => onPage(page + 1)}>
          <ChevronRight size={16} aria-hidden />
        </button>
      </div>
      <small role="status">{note}</small>
    </nav>
  );
}
