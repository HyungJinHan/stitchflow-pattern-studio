'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { CircleHelp, Minus, Plus, Sun, X } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/common/Hint';
import { useIsMac } from '@/hooks/useIsMac';
import { shortcutKeys, type ShortcutId } from '@/lib/client/shortcuts';
import { zoomStep } from '@/lib/client/zoom';
import { STITCHES } from '@/lib/crochet/stitches';
import type { StitchId } from '@/lib/crochet/types';
import styles from './Studio.module.css';
import { YarnIcon } from '@/components/common/LineIcon';

interface Props {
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
  /** 위치 옮기기 모드 */
  moving?: boolean;
  onMoving?: (on: boolean) => void;
  /** 글자 넣기 모드 */
  writing?: boolean;
  onWriting?: (on: boolean) => void;
  /** 뜨는 중에 화면을 켜 두고 있는지 */
  awake?: boolean;
}

/** 도안 위 도구 줄: 빼뜨기 표시 · 확대 (보기 설정) */
export function ChartToolbar(p: Props) {
  const t = useTranslations('toolbar');
  const mac = useIsMac();
  const keys = (id: ShortcutId) => shortcutKeys(id, mac);
  const wheel = (dir: string) => keys('zoomWheel').map((k) => (k === '휠' ? `휠 ${dir}` : k));
  const tk = useTranslations('knit');
  const tm = useTranslations('move');
  const tx = useTranslations('text');
  return (
    <div className={styles.toolbar} data-knitting={p.knitting || undefined}>
      <div className={styles.group}>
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
              // 켠 자리 그대로 「뜨는 중 | 끝내기」 — 켜기 · 끝내기를 한 버튼에
              <Button size="sm" className={`${styles.knitToggle} ${styles.knitOn}`} onClick={() => p.onKnit?.(false)} aria-pressed data-tip={tk('exitTip')}>
                <YarnIcon /> {tk('pill')}
                <span className={styles.knitDiv} aria-hidden />
                {tk('exit')} <X />
              </Button>
            ) : (
              <Button variant="outline" size="sm" className={styles.knitToggle} onClick={() => p.onKnit?.(true)} disabled={!p.canKnit} aria-pressed={false} data-tip={tk('startTip')}>
                <YarnIcon /> {tk('start')}
              </Button>
            )}
            {!p.knitting && p.onMoving && (
              <Button
                variant={p.moving ? 'default' : 'outline'}
                size="sm"
                className={`${styles.knitToggle} ${p.moving ? styles.knitOn : ''}`}
                onClick={() => p.onMoving?.(!p.moving)}
                disabled={!p.canKnit}
                aria-pressed={!!p.moving}
                data-tip={tm(p.moving ? 'exitTip' : 'startTip')}
              >
                {tm('start')}
              </Button>
            )}
            {!p.knitting && p.onWriting && (
              <Button
                variant={p.writing ? 'default' : 'outline'}
                size="sm"
                className={`${styles.knitToggle} ${p.writing ? styles.knitOn : ''}`}
                onClick={() => p.onWriting?.(!p.writing)}
                disabled={!p.canKnit}
                aria-pressed={!!p.writing}
                data-tip={tx(p.writing ? 'exitTip' : 'startTip')}
              >
                {tx('start')}
              </Button>
            )}
            {!p.knitting && <HowTo />}
            {p.knitting && (
              <span className={styles.knitMobileHint}>
                {p.awake && (
                  <span className={styles.knitAwake} data-tip={tk('awakeTip')}>
                    <Sun aria-hidden /> {tk('awake')}
                    <span className={styles.knitLong}> ·</span>
                  </span>
                )}
                <span className={styles.knitLong}>{tk('hint')}</span>
                <span className={styles.knitShort}>{tk('hintShort')}</span>
              </span>
            )}
          </>
        )}
      </div>
      {!p.knitting && p.tool && (
        <div className={styles.help}>
          {t.rich('toolHelp', { name: STITCHES[p.tool].name, b: (c) => <b>{c}</b> })}{' '}
          <Button variant="ghost" size="sm" onClick={p.onClearTool}>
            {t('clearTool')}
          </Button>
        </div>
      )}
    </div>
  );
}

const HOWTO_SEEN = 'stitchflow:howtoSeen';

/** 「? 조작법」 — 늘 떠 있던 도식 조작 안내 줄을 버튼 하나로 접었다. 처음 한 번만 저절로 펼친다 */
function HowTo() {
  const t = useTranslations('toolbar');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(HOWTO_SEEN)) setOpen(true);
    } catch {}
  }, []);
  const change = (v: boolean) => {
    setOpen(v);
    if (!v) {
      try {
        localStorage.setItem(HOWTO_SEEN, '1');
      } catch {}
    }
  };
  return (
    <span className={styles.howtoWrap}>
      <span className={styles.sep} />
      <DropdownMenu open={open} onOpenChange={change} modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className={styles.howto}>
            <CircleHelp /> {t('howto')}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className={styles.howtoPop}>
          {t.rich('editHelp', { b: (c) => <b>{c}</b>, sep: () => <span className={styles.howtoSep} aria-hidden /> })}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}
