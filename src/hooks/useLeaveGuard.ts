'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

type Action = () => void | Promise<void>;

/**
 * 저장 안 된 채로 떠나려 할 때 먼저 묻는다 (저장하고 이동 · 저장하지 않고 이동 · 머무르기).
 * guard(action) 은 저장할 것이 없으면 바로 action 을 한다.
 */
export function useLeaveGuard(store: { isDirty: () => boolean; save: () => Promise<boolean>; revert: () => void }) {
  const t = useTranslations('studio');
  const [leave, setLeave] = useState<{ action: Action } | null>(null);
  const [busy, setBusy] = useState(false);

  const guard = (action: Action) => {
    if (store.isDirty()) setLeave({ action });
    else void action();
  };

  const discardAndGo = () => {
    const action = leave?.action;
    store.revert();
    setLeave(null);
    void action?.();
  };

  const saveAndGo = async () => {
    const action = leave?.action;
    setBusy(true);
    const ok = await store.save();
    setBusy(false);
    setLeave(null);
    if (!ok) {
      toast.error(navigator.onLine ? t('leaveFailed') : t('leaveOffline'));
      return;
    }
    void action?.();
  };

  return { guard, open: !!leave, busy, stay: () => setLeave(null), discardAndGo, saveAndGo };
}
