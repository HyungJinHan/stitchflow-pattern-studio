'use client';

import { useIsMac } from '@/hooks/useIsMac';
import { keysOf, MOUSE_HINTS, SHORTCUTS } from '@/lib/client/shortcuts';
import { Dialog } from './Dialog';
import styles from './Dialog.module.css';
import { useTranslations } from 'next-intl';

/** ⌨ 단축키 창: 키보드 단축키 + 도안 위 마우스 조작 */
export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations('shortcutsDialog');
  const mac = useIsMac();
  return (
    <Dialog open={open} onClose={onClose} title={t('title')} medium>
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
      <h3 className={styles.keysHead}>{t('onChart')}</h3>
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
      <p className={styles.dim}>{t('saveNote')}</p>
    </Dialog>
  );
}
