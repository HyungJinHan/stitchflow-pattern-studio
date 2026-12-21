'use client';

import { useTranslations } from 'next-intl';
import { Minus, Plus, X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/common/Hint';
import { Keys } from '@/components/common/Keys';
import { useIsMac } from '@/hooks/useIsMac';
import { shortcutKeys, type ShortcutId } from '@/lib/client/shortcuts';
import { zoomStep } from '@/lib/client/zoom';
import { STITCHES } from '@/lib/crochet/stitches';
import type { StitchId } from '@/lib/crochet/types';
import styles from './Studio.module.css';

interface Props {
  useYarn: boolean;
  onUseYarn: (v: boolean) => void;
  yarn: string;
  onYarn: (v: string) => void;
  hasColors: boolean;
  onClearColors: () => void;
  showSlip: boolean;
  onShowSlip: (v: boolean) => void;
  zoom: number;
  onZoom: (fn: (z: number) => number) => void;
  tool: StitchId | null;
  onClearTool: () => void;
  /** 뜨는 중 모드 — 켜면 오른쪽에 «뜨는 중 · 끝내기», 휴대폰에서는 이 줄만 남는다 */
  knitting?: boolean;
  canKnit?: boolean;
  onKnit?: (on: boolean) => void;
}

/** 도안 위 도구 줄: 실 색상 · 빼뜨기 표시 · 확대 (보기 설정) */
export function ChartToolbar(p: Props) {
  const t = useTranslations('toolbar');
  const mac = useIsMac();
  const keys = (id: ShortcutId) => shortcutKeys(id, mac);
  const wheel = (dir: string) => keys('zoomWheel').map((k) => (k === '휠' ? `휠 ${dir}` : k));
  const tk = useTranslations('knit');
  return (
    <div className={styles.toolbar} data-knitting={p.knitting || undefined}>
      <div className={styles.group}>
        <label className={styles.yarn} data-tip={t('yarnTip')}>
          <Checkbox checked={p.useYarn} onCheckedChange={(v) => p.onUseYarn(v === true)} disabled={p.knitting} />
          {t('yarn')}
          <input type="color" value={p.yarn} onChange={(e) => p.onYarn(e.target.value)} />
        </label>
        <Button variant="outline" size="sm" onClick={p.onClearColors} disabled={!p.hasColors || p.knitting}>
          {t('clearColors')}
        </Button>
        <label className={styles.yarn} data-tip={t('slipTip')}>
          <Checkbox checked={p.showSlip} onCheckedChange={(v) => p.onShowSlip(v === true)} />
          {t('slip')}
        </label>
        <span className={styles.sep} />
        <span className={styles.zoomGroup}>
          <Hint label={t('zoomOut')} ways={[{ how: t('byKey'), keys: keys('zoomOut') }, { how: t('byMouse'), keys: wheel('↓') }]}>
            <Button variant="outline" size="sm" onClick={() => p.onZoom((z) => zoomStep(z, -1))} aria-label={t('zoomOut')}>
              <Minus />
            </Button>
          </Hint>
          <span className={styles.zoom}>{Math.round(p.zoom * 100)}%</span>
          <Hint label={t('zoomIn')} ways={[{ how: t('byKey'), keys: keys('zoomIn') }, { how: t('byMouse'), keys: wheel('↑') }]}>
            <Button variant="outline" size="sm" onClick={() => p.onZoom((z) => zoomStep(z, 1))} aria-label={t('zoomIn')}>
              <Plus />
            </Button>
          </Hint>
        </span>
        {p.onKnit && (
          <>
            <span className={styles.sep} />
            {p.knitting ? (
              // 켠 자리 그대로 «뜨는 중 | 끝내기» — 켜기 · 끝내기를 한 버튼에
              <Button size="sm" className={`${styles.knitToggle} ${styles.knitOn}`} onClick={() => p.onKnit?.(false)} aria-pressed data-tip={tk('exitTip')}>
                <span aria-hidden>🧶</span> {tk('pill')}
                <span className={styles.knitDiv} aria-hidden />
                {tk('exit')} <X />
              </Button>
            ) : (
              <Button variant="outline" size="sm" className={styles.knitToggle} onClick={() => p.onKnit?.(true)} disabled={!p.canKnit} aria-pressed={false} data-tip={tk('startTip')}>
                <span aria-hidden>🧶</span> {tk('start')}
              </Button>
            )}
            {p.knitting && (
              <span className={styles.knitMobileHint}>
                <span className={styles.knitLong}>{tk('hint')}</span>
                <span className={styles.knitShort}>{tk('hintShort')}</span>
              </span>
            )}
          </>
        )}
      </div>
      {!p.knitting && (
      <div className={styles.help}>
        {p.tool ? (
          <>
            {t.rich('toolHelp', { name: STITCHES[p.tool].name, b: (c) => <b>{c}</b> })}{' '}
            <Button variant="ghost" size="sm" onClick={p.onClearTool}>
              {t('clearTool')}
            </Button>
          </>
        ) : p.useYarn ? (
          <>{t.rich('paintHelp', {
              b: (c) => <b>{c}</b>,
              alt: () => <Keys keys={[mac ? '⌥' : 'Alt', '클릭']} />,
              shift: () => <Keys keys={[mac ? '⇧' : 'Shift', '클릭']} />,
            })}</>
        ) : (
          <span className={styles.helpGroups}>{t.rich('editHelp', { b: (c) => <b>{c}</b>, sep: () => <span className={styles.helpSep} aria-hidden /> })}</span>
        )}
      </div>
      )}
    </div>
  );
}
