'use client';
import { useRef, useState } from 'react';
import { GripVertical, Plus } from 'lucide-react';
import { useBackLayer } from '@/lib/client/useBackLayer';
import { KIND_NAME_MAX, kindNameError, KINDS_MAX, moveTo, type ShopKind } from '@/lib/shopKinds';
import styles from './admin.module.css';

/** 카테고리 카드 — 끌어서 순서, 누르면 이름 고치기 · 지우기 */
export function KindsCard({ kinds, counts, onOrder, onEdit, onAdd }: { kinds: ShopKind[]; counts: Map<string, number>; onOrder: (kinds: ShopKind[]) => void; onEdit: (kind: ShopKind) => void; onAdd: () => void }) {
  const [drag, setDrag] = useState<{ id: string; ids: string[] } | null>(null);
  const start = useRef<{ id: string; x: number; y: number } | null>(null);
  /** 끌고 놓은 직후의 누름은 «고치기» 가 아니다 */
  const dragged = useRef(false);
  const ids = kinds.map((k) => k.id);
  const shown = drag?.ids ?? ids;
  const order = (next: string[]) => onOrder(next.map((id) => kinds.find((k) => k.id === id)!));

  const over = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s || (!drag && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 6)) return;
    dragged.current = true;
    const at = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-kind]');
    const id = at?.dataset.kind;
    let next = shown;
    if (at && id && id !== s.id) {
      // 너비가 다른 칩끼리 자리를 바꿨다 되돌아가기를 되풀이하지 않게, 가운데를 지났을 때만 바꾼다
      const r = at.getBoundingClientRect();
      const forward = shown.indexOf(id) > shown.indexOf(s.id);
      const past = e.clientX > r.left + r.width / 2;
      if (forward === past) next = moveTo(shown, s.id, id);
    }
    setDrag({ id: s.id, ids: next });
  };
  const drop = () => {
    if (drag && drag.ids.join() !== ids.join()) order(drag.ids);
    start.current = null;
    setDrag(null);
  };

  return (
    <section className={styles.kindsCard}>
      <h2>카테고리</h2>
      <p>작품 페이지에 이 순서대로 버튼이 나와요. 끌어서 순서를 바꾸고, 누르면 이름을 고치거나 지울 수 있어요. 작품이 없는 카테고리는 손님에게 보이지 않아요.</p>
      <div className={styles.chips}>
        {kinds.map((k) => (
          <button
            key={k.id}
            type="button"
            data-kind={k.id}
            className={`${styles.chip} ${drag?.id === k.id ? styles.chipLift : ''}`}
            style={{ order: shown.indexOf(k.id) }}
            aria-label={`${k.name}, 작품 ${counts.get(k.id) ?? 0}개. 누르면 고치기, 왼쪽 · 오른쪽 화살표로 순서 바꾸기`}
            onPointerDown={(e) => {
              dragged.current = false;
              if (e.button !== 0) return;
              // 손가락으로는 손잡이만 끈다 — 이름 쪽을 밀면 화면이 넘어가야 한다
              if (e.pointerType !== 'mouse' && !(e.target as Element).closest('[data-grip]')) return;
              start.current = { id: k.id, x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={over}
            onPointerUp={drop}
            onPointerCancel={() => {
              start.current = null;
              setDrag(null);
            }}
            onClick={() => !dragged.current && onEdit(k)}
            onKeyDown={(e) => {
              const to = ids[ids.indexOf(k.id) + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : NaN)];
              if (to) order(moveTo(ids, k.id, to));
            }}
          >
            <i data-grip>
              <GripVertical aria-hidden />
            </i>
            {k.name}
            <small>{counts.get(k.id) ?? 0}</small>
          </button>
        ))}
        {kinds.length < KINDS_MAX && (
          <button type="button" className={`${styles.chip} ${styles.chipNew}`} style={{ order: 99 }} onClick={onAdd}>
            <Plus aria-hidden /> 카테고리 추가
          </button>
        )}
      </div>
    </section>
  );
}

/** 카테고리 추가 · 이름 고치기 · 지우기 창. kind 가 없으면 새로 만든다 */
export function KindDialog({ kind, kinds, count, onSave, onRemove, onClose }: { kind: ShopKind | null; kinds: ShopKind[]; count: number; onSave: (name: string) => void; onRemove: () => void; onClose: () => void }) {
  useBackLayer(onClose);
  const [name, setName] = useState(kind?.name ?? '');
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const title = removing ? `「${kind!.name}」 카테고리를 지울까요?` : kind ? '카테고리 고치기' : '카테고리 추가';
  return (
    <div className={styles.dim} onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className={`${styles.dialog} ${styles.leave}`} role="dialog" aria-modal="true" aria-label={title}>
        <b>{title}</b>
        {removing ? (
          <>
            <p>{count ? `작품은 지워지지 않아요. 이 카테고리의 작품 ${count}개는 분류가 없어지고, 작품 페이지의 「전체」에서만 보여요.` : '이 카테고리에는 작품이 없어요.'}</p>
            <div className={styles.leaveBtns}>
              <button type="button" className={styles.ghost} onClick={onClose}>
                닫기
              </button>
              <button type="button" className={styles.primary} autoFocus onClick={onRemove}>
                지우기
              </button>
            </div>
          </>
        ) : (
          <form
            className={styles.kindForm}
            onSubmit={(e) => {
              e.preventDefault();
              const bad = kindNameError(name, kinds, kind?.id);
              if (bad) setError(bad);
              else onSave(name.trim());
            }}
          >
            <input
              autoFocus
              value={name}
              maxLength={KIND_NAME_MAX}
              placeholder="예: 크리스마스"
              aria-label="카테고리 이름"
              aria-invalid={!!error}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
            />
            {error && <p role="alert">{error}</p>}
            <div className={styles.leaveBtns}>
              {kind && (
                <button type="button" className={`${styles.ghost} ${styles.kindDel}`} onClick={() => setRemoving(true)}>
                  지우기
                </button>
              )}
              <button type="button" className={styles.ghost} onClick={onClose}>
                닫기
              </button>
              <button type="submit" className={styles.primary}>
                {kind ? '확인' : '추가'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
