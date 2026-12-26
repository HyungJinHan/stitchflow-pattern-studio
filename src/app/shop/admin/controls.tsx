'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { Pager } from '@/components/common/Pager';
import styles from './admin.module.css';

/** 관리 페이지의 쪽 번호 */
export function AdminPager({ note, ...p }: { page: number; pages: number; onPage: (page: number) => void; note: string }) {
  return <Pager {...p} className={styles.pager} note={note} labels={{ nav: '쪽 번호', prev: '이전 쪽', next: '다음 쪽', page: (n) => `${n}쪽` }} />;
}

/** 작품 이름 찾기 칸 */
export function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className={styles.search}>
      <Search aria-hidden />
      <input type="text" inputMode="search" enterKeyHint="search" value={value} placeholder="작품 이름 찾기" aria-label="작품 이름 찾기" onChange={(e) => onChange(e.target.value)} />
      {value && (
        <button type="button" aria-label="지우고 모두 보기" onClick={() => onChange('')}>
          <X aria-hidden />
        </button>
      )}
    </label>
  );
}

export interface MenuItem {
  id: string;
  label: string;
  count?: number;
}

/** 하나를 고르는 메뉴 단추. extra 는 맨 아래 따로 놓는 동작 */
export function MenuButton({ label, button, className, items, value, onPick, extra }: { label: string; button: React.ReactNode; className: string; items: MenuItem[]; value: string; onPick: (id: string) => void; extra?: { label: string; run: () => void } }) {
  const [open, setOpen] = useState<{ up: boolean; max: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener('pointerdown', out);
    box.current?.querySelector<HTMLElement>('[aria-checked=true]')?.focus({ preventScroll: true });
    return () => document.removeEventListener('pointerdown', out);
  }, [open]);

  const toggle = () => {
    if (open) return setOpen(null);
    // 위 줄(탭)과 아래 저장 막대 사이에서 열고, 아래가 모자라면 넓은 쪽으로. 그래도 모자라면 메뉴 안에서 민다
    const r = trigger.current!.getBoundingClientRect();
    const below = innerHeight - 80 - r.bottom;
    const above = r.top - 116;
    const need = 24 + (items.length + (extra ? 1 : 0)) * 42;
    const up = below < need && above > below;
    setOpen({ up, max: Math.max(150, Math.min(340, up ? above : below)) });
  };
  const close = () => {
    setOpen(null);
    trigger.current?.focus({ preventScroll: true });
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return close();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const list = [...box.current!.querySelectorAll<HTMLElement>('[role^=menuitem]')];
    if (!list.length) return;
    e.preventDefault();
    const at = list.indexOf(document.activeElement as HTMLElement);
    list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus();
  };
  return (
    <div className={styles.menuBox} ref={box} onKeyDown={open ? onKey : undefined}>
      <button ref={trigger} type="button" className={className} aria-haspopup="menu" aria-expanded={!!open} aria-label={label} onClick={toggle}>
        {button}
        <ChevronDown aria-hidden />
      </button>
      {open && (
        <div role="menu" aria-label={label} className={`${styles.menu} ${open.up ? styles.menuUp : ''}`} style={{ maxHeight: open.max }}>
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              role="menuitemradio"
              aria-checked={it.id === value}
              onClick={() => {
                onPick(it.id);
                close();
              }}
            >
              <span>{it.label}</span>
              {it.count !== undefined && <small>{it.count}</small>}
              {it.id === value && <Check aria-hidden />}
            </button>
          ))}
          {extra && (
            <button
              type="button"
              role="menuitem"
              className={styles.menuExtra}
              onClick={() => {
                close();
                extra.run();
              }}
            >
              {extra.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
