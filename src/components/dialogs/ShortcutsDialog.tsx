'use client';

import { useIsMac } from '@/hooks/useIsMac';
import { keysOf, MOUSE_HINTS, SHORTCUTS } from '@/lib/client/shortcuts';
import { Keys } from '@/components/common/Keys';
import { Dialog } from './Dialog';
import styles from './Dialog.module.css';
import { useTranslations } from 'next-intl';

/** ⌨ 단축키 창: 키보드 단축키 + 도안 위 마우스 조작 (체험에서는 저장 · 되돌리기 줄을 뺀다) */
export function ShortcutsDialog({ open, onClose, trial }: { open: boolean; onClose: () => void; trial?: boolean }) {
  const t = useTranslations('shortcutsDialog');
  const mac = useIsMac();
  return (
    <Dialog open={open} onClose={onClose} title={t('title')} medium>
      <table className={styles.keys}>
        <tbody>
          {SHORTCUTS.filter((s) => !trial || (s.id !== 'save' && s.id !== 'revert')).map((s) => (
            <tr key={s.id}>
              <td className={styles.keyCell}>
                <Keys keys={keysOf(s, mac)} large />
                {s.hint && (
                  <span className={styles.keyHint}>
                    (<Keys keys={s.hint.split(' + ')} large />)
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
          {MOUSE_HINTS.map((m, i) => (
            <tr key={i}>
              <td className={styles.keyCell}>
                {m.what}
                {m.keys && <Keys keys={(mac && m.macKeys) || m.keys} large className="ml-2" />}
              </td>
              <td>{m.how}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!trial && <p className={styles.dim}>{t('saveNote')}</p>}
    </Dialog>
  );
}
