'use client';

import { Dialog } from './Dialog';
import styles from './Dialog.module.css';

interface Props {
  open: boolean;
  busy: boolean;
  onSaveAndGo: () => void;
  onDiscardAndGo: () => void;
  onStay: () => void;
}

/** 저장 안 된 채로 다른 화면(전체 작품 · 다른 작품)으로 갈 때 묻는 창 */
export function LeaveDialog({ open, busy, onSaveAndGo, onDiscardAndGo, onStay }: Props) {
  return (
    <Dialog open={open} onClose={onStay} title="저장하지 않은 수정이 있어요">
      <p>이 작품에서 바꾼 도안 · 제목을 아직 저장하지 않았어요.</p>
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={onStay} disabled={busy}>
          머무르기
        </button>
        <button type="button" className="btn" onClick={onDiscardAndGo} disabled={busy}>
          저장하지 않고 이동
        </button>
        <button type="button" className="btn btn-primary" onClick={onSaveAndGo} disabled={busy}>
          {busy ? '저장 중…' : '저장하고 이동'}
        </button>
      </div>
    </Dialog>
  );
}
