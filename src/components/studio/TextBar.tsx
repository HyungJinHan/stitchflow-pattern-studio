'use client';

import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Minus, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ColorPick } from '@/components/common/ColorPick';
import { Button } from '@/components/ui/button';
import type { useTextTool } from '@/hooks/useTextTool';
import { NOTE_SIZE } from '@/lib/crochet/notes';
import styles from './Studio.module.css';

/** 글자 넣기를 켠 동안 도식 위에 나오는 줄 — 위치 옮기기와 같은 자리 */
export function TextBar({ text }: { text: ReturnType<typeof useTextTool> }) {
  const t = useTranslations('text');
  const aligns = [
    ['left', AlignLeft],
    [undefined, AlignCenter],
    ['right', AlignRight],
  ] as const;
  return (
    // 치는 중에 버튼을 눌러도 커서가 글자에 남게 한다
    <div className={styles.moveBar} role="group" aria-label={t('start')} data-textbar onMouseDown={(e) => !(e.target instanceof HTMLInputElement) && e.preventDefault()}>
      <span className={styles.textSize}>
        {t('size')}
        <Button variant="outline" size="sm" onClick={() => text.setSize(text.size - 1)} disabled={text.size <= NOTE_SIZE.min} aria-label={t('smaller')}>
          <Minus />
        </Button>
        <b>{text.size}</b>
        <Button variant="outline" size="sm" onClick={() => text.setSize(text.size + 1)} disabled={text.size >= NOTE_SIZE.max} aria-label={t('bigger')}>
          <Plus />
        </Button>
      </span>
      <span className={styles.textColor}>
        <ColorPick value={text.color} onPick={text.setColor} />
      </span>
      <span className={styles.textStyle}>
        <Button variant="outline" size="sm" aria-pressed={text.bold} onClick={() => text.setBold(!text.bold)} aria-label={t('bold')} data-tip={t('bold')}>
          <Bold />
        </Button>
        <Button variant="outline" size="sm" aria-pressed={text.italic} onClick={() => text.setItalic(!text.italic)} aria-label={t('italic')} data-tip={t('italic')}>
          <Italic />
        </Button>
        {aligns.map(([v, Icon]) => {
          const name = t(v === 'left' ? 'alignLeft' : v === 'right' ? 'alignRight' : 'alignCenter');
          return (
            <Button key={name} variant="outline" size="sm" aria-pressed={text.align === v} onClick={() => text.setAlign(v)} aria-label={name} data-tip={name}>
              <Icon />
            </Button>
          );
        })}
      </span>
      <Button variant="outline" size="sm" className={styles.textDelete} onClick={text.remove} disabled={!text.current}>
        {t('delete')}
      </Button>
    </div>
  );
}
