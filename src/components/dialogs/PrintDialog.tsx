'use client';

import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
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
  const [o, setO] = useState(initial);
  // 열 때마다 마지막 설정에서 시작
  useEffect(() => {
    if (open) setO(initial);
  }, [open]);
  const set = <K extends keyof PrintOptions>(k: K, v: PrintOptions[K]) => setO((x) => ({ ...x, [k]: v }));

  return (
    <Dialog open={open} onClose={onClose} title="인쇄 설정" medium>
      <div className={styles.body}>
        {partCount > 1 && (
          <Group
            label="범위"
            value={o.scope}
            onChange={(v) => set('scope', v)}
            choices={[
              { value: 'all', title: '모든 파츠', desc: `파츠 ${partCount}종을 차례로` },
              { value: 'part', title: '지금 파츠만', desc: partName },
            ]}
          />
        )}
        <Group
          label="배치"
          value={o.layout}
          onChange={(v) => set('layout', v)}
          choices={[
            { value: 'stack', title: '위아래', desc: '도식 위, 글은 아래에 넓게 (글이 길면 두 단)', art: StackArt },
            { value: 'side', title: '나란히', desc: '도식은 왼쪽, 글은 오른쪽. 글이 짧을 때 좋아요', art: SideArt },
          ]}
        />
        <Group
          label="서술형 도안"
          value={o.text}
          onChange={(v) => set('text', v)}
          choices={[
            { value: 'raw', title: '적힌 그대로', desc: '화면의 글과 똑같이' },
            { value: 'compact', title: '반복 줄여서', desc: '풀어 쓴 반복을 «( … ) x 12» 로 줄여요. 코 순서가 똑같은 줄만 바꾸고 메모는 그대로 둬요' },
          ]}
        />
        {hasPhoto && (
          <label className={styles.photo}>
            <Checkbox checked={o.photo && o.scope === 'all'} disabled={o.scope === 'part'} onCheckedChange={(v) => set('photo', v === true)} />
            완성 사진 넣기 {o.scope === 'part' && <small>(지금 파츠만 인쇄할 때는 빠집니다)</small>}
          </label>
        )}
        <p className={styles.note}>A4 용지 · 파츠 제목과 도식은 한 장에 붙여 두고, 글이 길면 다음 장으로 이어집니다.</p>
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>
            취소
          </Button>
          <Button onClick={() => onPrint(o)}>
            <Printer />
            인쇄
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
