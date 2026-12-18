'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { isMac } from '@/lib/client/shortcuts';
import s from './Inquiry.module.css';

/** 문의 글의 코드 블록 — 오른쪽 위 «복사» 로 안의 글(도안)을 그대로 복사한다 */
export function CopyPre({ text, children }: { text?: string; children?: React.ReactNode }) {
  const t = useTranslations('inquiry');
  const ref = useRef<HTMLPreElement>(null);
  const [done, setDone] = useState(false);
  const copy = async () => {
    const value = (text ?? ref.current?.innerText ?? '').replace(/\n$/, '');
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      window.setTimeout(() => setDone(false), 1500);
      // 붙여 넣는 법을 화면 위쪽에 크게 알려 준다 (12-18 형진님)
      const keys = isMac(navigator.platform) ? '⌘ + V' : 'Ctrl + V';
      toast.success(t('copiedToast'), { description: t('pasteHint', { keys }), position: 'top-center', duration: 4000 });
    } catch {
      // 복사가 막힌 브라우저: 글을 직접 골라 복사
      toast.error(t('copyFailed'), { position: 'top-center' });
    }
  };
  return (
    <div className={s.preWrap}>
      <pre ref={ref}>{children ?? text}</pre>
      <button type="button" className={s.copy} onClick={copy} aria-label={t('copyTip')} data-tip={t('copyTip')}>
        {done ? t('copied') : t('copy')}
      </button>
    </div>
  );
}
