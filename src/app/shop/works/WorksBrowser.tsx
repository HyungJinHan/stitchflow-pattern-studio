'use client';

import { useState } from 'react';
import { kindCounts, WORKS_STEP, type ShopKind, type WorkKinds } from '@/lib/shopKinds';
import type { ShowcaseItem } from '@/lib/showcase';
import { ShopWorks } from '../ShopWorks';
import styles from '../shop.module.css';

/**
 * 카테고리 버튼과 «더 보기» — 고른 것과 펼친 수를 주소(?kind= · n=)에 적어 둔다.
 * 작품을 보고 뒤로 오면 서버가 그 주소 그대로 다시 그려서 보던 자리로 돌아온다.
 */
export function WorksBrowser({ works, kinds, workKinds, base, ...from }: { works: ShowcaseItem[]; kinds: ShopKind[]; workKinds: WorkKinds; base: '' | '/shop'; kind: string; count: number }) {
  const counts = kindCounts(works, workKinds);
  const filled = kinds.filter((k) => counts.has(k.id));
  const [kind, setKind] = useState(filled.some((k) => k.id === from.kind) ? from.kind : '');
  const [count, setCount] = useState(Math.max(WORKS_STEP, from.count));

  const show = (nextKind: string, nextCount: number) => {
    setKind(nextKind);
    setCount(nextCount);
    const q = new URLSearchParams();
    if (nextKind) q.set('kind', nextKind);
    if (nextCount > WORKS_STEP) q.set('n', String(nextCount));
    const s = q.toString();
    history.replaceState(history.state, '', location.pathname + (s ? `?${s}` : ''));
  };

  const list = kind ? works.filter((w) => workKinds[w.id] === kind) : works;
  const button = (id: string, name: string, n: number) => (
    <button key={id} type="button" aria-pressed={kind === id} onClick={() => show(id, WORKS_STEP)}>
      {name} <small>{n}</small>
    </button>
  );
  return (
    <>
      {filled.length > 0 && (
        <div className={styles.kinds} role="group" aria-label="카테고리">
          {button('', '전체', works.length)}
          {filled.map((k) => button(k.id, k.name, counts.get(k.id)!))}
        </div>
      )}
      <ShopWorks works={list.slice(0, count)} base={base} />
      {list.length > count && (
        <div className={styles.more}>
          <button type="button" className={`${styles.btn} ${styles.line}`} onClick={() => show(kind, count + WORKS_STEP)}>
            더 보기
          </button>
          <small>
            {list.length}점 중 {count}점을 보고 있어요
          </small>
        </div>
      )}
    </>
  );
}

/** 작품 한 장의 「← 작품 모음」 — 작품 모음에서 왔으면 뒤로 가서 보던 카테고리와 자리로 돌아간다 */
export function BackToWorks({ href, className }: { href: string; className: string }) {
  return (
    <a
      className={className}
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || !document.referrer) return;
        const came = new URL(document.referrer);
        if (came.origin !== location.origin || came.pathname !== href) return;
        e.preventDefault();
        history.back();
      }}
    >
      ← 작품 모음
    </a>
  );
}
