'use client';

import { useTranslations } from 'next-intl';
import { Minus, Plus } from 'lucide-react';
import { Segmented } from '@/components/common/Segmented';
import { Button } from '@/components/ui/button';
import { MOVE_WIDTH, type useMoveTool } from '@/hooks/useMoveTool';
import styles from './Studio.module.css';

/** 위치 옮기기를 켠 동안 도식 위에 나오는 줄 — 휴대폰에서는 기호 판 자리에 나온다 */
export function MoveBar({ move }: { move: ReturnType<typeof useMoveTool> }) {
  const t = useTranslations('move');
  const near = move.mode === 'near';
  return (
    <div className={styles.moveBar} role="group" aria-label={t('start')}>
      <Segmented
        label={t('range')}
        value={move.mode}
        onChange={move.setMode}
        options={[
          { value: 'one', label: t('one') },
          { value: 'near', label: t('near') },
          { value: 'row', label: t('row') },
        ]}
      />
      <span className={styles.moveWidth} data-off={!near || undefined}>
        {t('width')}
        <Button variant="outline" size="sm" onClick={() => move.setWidth(move.width - 1)} disabled={!near || move.width <= MOVE_WIDTH.min} aria-label={t('narrower')}>
          <Minus />
        </Button>
        <b>{t('widthValue', { n: move.width })}</b>
        <Button variant="outline" size="sm" onClick={() => move.setWidth(move.width + 1)} disabled={!near || move.width >= MOVE_WIDTH.max} aria-label={t('wider')}>
          <Plus />
        </Button>
      </span>
      <span className={styles.moveReset}>
        <Button variant="outline" size="sm" onClick={move.resetPicked} disabled={!move.canResetPicked}>
          {t('resetPicked')}
        </Button>
        <Button variant="outline" size="sm" onClick={move.resetAll} disabled={!move.canResetAll}>
          {t('resetAll')}
        </Button>
      </span>
    </div>
  );
}
