'use client';

import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import type { PrintOptions } from '@/lib/client/printOptions';
import { Dialog } from './Dialog';
import styles from './PrintDialog.module.css';

interface Choice<T> {
  value: T;
  title: string;
  desc: string;
  /** 고르기 전에 모양을 보여 주는 작은 그림 */
  art?: React.ReactNode;
}

/** 배치 그림 — 동그라미가 도식, 줄이 서술형 도안 */
const SideArt = (
  <svg viewBox="0 0 60 44" aria-hidden>
    <circle cx="17" cy="16" r="10" />
    {[8, 14, 20, 26, 32, 38].map((y) => (
      <line key={y} x1="33" x2="55" y1={y} y2={y} />
    ))}
  </svg>
);
const StackArt = (
  <svg viewBox="0 0 60 44" aria-hidden>
    <circle cx="30" cy="12" r="8" />
    {[26, 31, 36, 41].map((y) => (
      <g key={y}>
        <line x1="5" x2="28" y1={y} y2={y} />
        <line x1="32" x2="55" y1={y} y2={y} />
      </g>
    ))}
  </svg>
);

function Group<T extends string>({ label, value, choices, onChange }: { label: string; value: T; choices: Choice<T>[]; onChange: (v: T) => void }) {
  return (
    <fieldset className={styles.group}>
      <legend>{label}</legend>
      <div className={styles.choices} role="radiogroup" aria-label={label}>
        {choices.map((c) => (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={value === c.value}
            className={`${styles.choice} ${value === c.value ? styles.on : ''}`}
            onClick={() => onChange(c.value)}
          >
            {c.art && <span className={styles.art}>{c.art}</span>}
            <b>{c.title}</b>
            <small>{c.desc}</small>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** 🖨 인쇄 설정 — 고른 뒤 «인쇄» 를 누르면 브라우저 인쇄 미리보기로 */
export function PrintDialog({
  open,
  initial,
  partName,
  partCount,
  hasPhoto,
  onClose,
  onPrint,
}: {
  open: boolean;
  initial: PrintOptions;
  /** 지금 파츠 이름 */
  partName: string;
  partCount: number;
  hasPhoto: boolean;
  onClose: () => void;
  onPrint: (o: PrintOptions) => void;
}) {
  const t = useTranslations('print');
  const tc = useTranslations('common');
  const [o, setO] = useState(initial);
  // 열 때마다 마지막 설정에서 시작
  useEffect(() => {
    if (open) setO(initial);
  }, [open]);
  const set = <K extends keyof PrintOptions>(k: K, v: PrintOptions[K]) => setO((x) => ({ ...x, [k]: v }));

  return (
    <Dialog open={open} onClose={onClose} title={t('title')} medium>
      <div className={styles.body}>
        {partCount > 1 && (
          <Group
            label={t('scope')}
            value={o.scope}
            onChange={(v) => set('scope', v)}
            choices={[
              { value: 'all', title: t('scopeAll'), desc: t('scopeAllDesc', { count: partCount }) },
              { value: 'part', title: t('scopePart'), desc: partName },
            ]}
          />
        )}
        <Group
          label={t('layout')}
          value={o.layout}
          onChange={(v) => set('layout', v)}
          choices={[
            { value: 'stack', title: t('stack'), desc: t('stackDesc'), art: StackArt },
            { value: 'side', title: t('side'), desc: t('sideDesc'), art: SideArt },
          ]}
        />
        <Group
          label={t('text')}
          value={o.text}
          onChange={(v) => set('text', v)}
          choices={[
            { value: 'raw', title: t('raw'), desc: t('rawDesc') },
            { value: 'compact', title: t('compact'), desc: t('compactDesc') },
          ]}
        />
        {hasPhoto && (
          <label className={styles.photo}>
            <Checkbox checked={o.photo && o.scope === 'all'} disabled={o.scope === 'part'} onCheckedChange={(v) => set('photo', v === true)} />
            {t('photo')} {o.scope === 'part' && <small>{t('photoPartOnly')}</small>}
          </label>
        )}
        <p className={styles.note}>{t('note')}</p>
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button onClick={() => onPrint(o)}>
            <Printer />
            {t('print')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
