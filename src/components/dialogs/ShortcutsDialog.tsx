'use client';

import { useIsMac } from '@/hooks/useIsMac';
import { keysOf, MOUSE_HINTS, SHORTCUTS } from '@/lib/client/shortcuts';
import { Dialog } from './Dialog';
import styles from './Dialog.module.css';

/** ⌨ 단축키 창: 키보드 단축키 + 도안 위 마우스 조작 */
export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const mac = useIsMac();
  return (
    <Dialog open={open} onClose={onClose} title="단축키">
      <table className={styles.keys}>
        <tbody>
          {SHORTCUTS.map((s) => (
            <tr key={s.id}>
              <td className={styles.keyCell}>
                {keysOf(s, mac).map((k, i) => (
                  <span key={i}>
                    {i > 0 && <span className={styles.keyPlus}>+</span>}
                    <kbd>{k}</kbd>
                  </span>
                ))}
                {s.hint && (
                  <span className={styles.keyHint}>
                    (
                    {s.hint.split(' + ').map((k, i) => (
                      <span key={i}>
                        {i > 0 && <span className={styles.keyPlus}>+</span>}
                        <kbd>{k}</kbd>
                      </span>
                    ))}
                    )
                  </span>
                )}
              </td>
              <td>
                <b>{s.label}</b>
                <small>{s.desc}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3 className={styles.keysHead}>도안 위에서</h3>
      <table className={styles.keys}>
        <tbody>
          {MOUSE_HINTS.map((m) => (
            <tr key={m.what}>
              <td className={styles.keyCell}>{m.what}</td>
              <td>{m.how}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.dim}>저장은 «저장» 버튼이나 단축키로만 합니다. 저장하지 않은 수정은 «되돌리기» 나 새로고침으로 버릴 수 있어요.</p>
    </Dialog>
  );
}
