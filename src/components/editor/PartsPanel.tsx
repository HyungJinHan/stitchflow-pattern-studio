'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm';
import { SHAPE_LABEL } from '@/lib/crochet/presets';
import type { AroundView, FlatDir, JoinMode, Part, Shape } from '@/lib/crochet/types';
import { PART_FOLD_OVER, visibleParts } from '@/lib/client/partFold';
import { Stepper } from '@/components/common/Stepper';
import { Segmented } from '@/components/common/Segmented';
import styles from './Panel.module.css';
import { LineIcon } from '@/components/common/LineIcon';

interface Props {
  parts: Part[];
  activeId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onChange: (id: string, patch: Partial<Part>) => void;
  /** 시작 방법 (예: «원형뜨기 시작 (빼뜨기 마무리)») — 요약줄에 늘 전체를 보인다 */
  startLabel: string;
  /** 둘레뜨기(펼친 그림)일 때만: 시작 줄의 기본 단 시작 자리 (오른쪽에서 몇 코째) · 고를 수 있는 끝 · 시작 줄이 있는지 */
  startFrom?: { value: number; max: number; hasStart: boolean } | null;
  /** 단 시작 자리를 바꾸면 시작 줄 글을 고친다 */
  onStartFrom?: (n: number) => void;
  /** 둘레뜨기: 한 줄 그리기 (가운데 생략 / 모두 그리기) · 기둥 양옆 코 수 — 지금 그림에 쓰인 값 */
  aroundView?: { view: AroundView; keep: number } | null;
  /** 평면이고 세트 반복 줄이 있을 때만: 접어서 보기 / 모두 그리기 */
  setView?: AroundView | null;
}

/**
 * 작품 파츠 — 탭 + 요약줄(모양 · 단 마무리 · ⚙). 이름 · 수량 · 모양 · 단 마무리는 ⚙ 를 눌러 펼친다.
 *  파츠를 새로 만들면 바로 펼친다. 휴대폰 「작품」 탭에서는 늘 펼쳐 둔다 (data-part-settings).
 */
export function PartsPanel({ parts, activeId, onSelect, onAdd, onRemove, onChange, startLabel, startFrom, onStartFrom, aroundView, setView }: Props) {
  const t = useTranslations('parts');
  const tc = useTranslations('common');
  const confirm = useConfirm();
  const part = parts.find((p) => p.id === activeId) ?? parts[0];
  const [open, setOpen] = useState(false);
  const finish = part.shape === 'flat' ? t(part.flatDir ?? 'turn') : part.join === 'spiral' ? t('spiral') : t('joined');

  return (
    <section className={styles.section}>
      <div className={styles.sectionTitle}>
        <span>{t('title')}</span>
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={() => {
            onAdd();
            setOpen(true);
          }}
        >
          {t('add')}
        </Button>
      </div>
      <PartTabs parts={parts} activeId={part.id} onSelect={onSelect} label={t('pick')} />
      <button type="button" className={styles.partSummary} aria-expanded={open} onClick={() => setOpen((v) => !v)} data-tip={t('settingsTip')} data-part-summary="">
        <span className={styles.partSummaryText}>
          <b>{tc(`shape.${part.shape}`)}</b>
          {finish && <> · {finish}</>}
          {startLabel !== SHAPE_LABEL[part.shape] && <span className={styles.partStart}>{startLabel}</span>}
        </span>
        <span className={styles.partGear}>
          <LineIcon e="⚙" /> {t('settings')} <span aria-hidden>{open ? '▴' : '▾'}</span>
        </span>
      </button>
      <div className={styles.partSettings} data-open={open || undefined} data-part-settings="">
        <div className={styles.row}>
          <Input
            className="h-7 flex-1 bg-secondary text-xs"
            value={part.name}
            placeholder={t('name')}
            aria-label={t('name')}
            maxLength={60}
            onChange={(e) => onChange(part.id, { name: e.target.value })}
          />
          <label className={styles.qty}>
            {t('qty')}
            <Input
              className="h-7 w-[52px] bg-secondary px-1 text-center text-xs"
              type="number"
              min={1}
              max={99}
              value={part.qty}
              onChange={(e) => onChange(part.id, { qty: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })}
            />
          </label>
          {/* 꺼진 버튼은 마우스 이벤트를 받지 않아 감싼 span 에 말풍선을 단다 */}
          <span className="inline-flex" data-tip={parts.length <= 1 ? t('deleteOnly') : t('deleteTip')}>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              disabled={parts.length <= 1}
              onClick={async () => {
                const ok = await confirm({
                  title: t('deleteTitle', { name: part.name }),
                  description: t('deleteDesc'),
                  action: t('delete'),
                  destructive: true,
                });
                if (ok) onRemove(part.id);
              }}
            >
              {t('delete')}
            </Button>
          </span>
        </div>
        <div className={styles.row}>
          <label className={styles.field}>
            {t('shape')}
            <Select value={part.shape} onValueChange={(v) => onChange(part.id, { shape: v as Shape })}>
              <SelectTrigger size="sm" className="w-full bg-secondary text-xs text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SHAPE_LABEL) as Shape[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {tc(`shape.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          {part.shape === 'flat' ? (
            <label className={styles.field}>
              {t('flatDir')}
              <Select value={part.flatDir ?? 'turn'} onValueChange={(v) => onChange(part.id, { flatDir: v as FlatDir })}>
                <SelectTrigger size="sm" className="w-full bg-secondary text-xs text-foreground" data-tip={t('flatDirTip')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="turn">{t('turn')}</SelectItem>
                  <SelectItem value="oneway">{t('oneway')}</SelectItem>
                  <SelectItem value="round">{t('round')}</SelectItem>
                </SelectContent>
              </Select>
            </label>
          ) : (
            <label className={styles.field}>
              {t('join')}
              <Select value={part.join} onValueChange={(v) => onChange(part.id, { join: v as JoinMode })}>
                <SelectTrigger size="sm" className="w-full bg-secondary text-xs text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="joined">{t('joined')}</SelectItem>
                  <SelectItem value="spiral">{t('spiral')}</SelectItem>
                </SelectContent>
              </Select>
            </label>
          )}
        </div>
        {startFrom && onStartFrom && <StartFromField {...startFrom} onChange={onStartFrom} />}
        {setView && (
          <div className={styles.startFrom}>
            <span className={styles.startFromLabel} data-tip={t('setViewTip')}>
              {t('setView')}
            </span>
            <Segmented
              fill
              label={t('setView')}
              value={setView}
              onChange={(v) => onChange(part.id, { setView: v })}
              options={[
                { value: 'fold', label: t('setFold') },
                { value: 'full', label: t('aroundFull') },
              ]}
            />
          </div>
        )}
        {aroundView && <AroundViewField {...aroundView} onChange={(patch) => onChange(part.id, patch)} />}
      </div>
    </section>
  );
}

/** 파츠 탭 — 작품 파츠 칸과 「크게 쓰기」 화면에서 같이 쓴다. 많으면 「+ N개 더」로 접는다 */
export function PartTabs({ parts, activeId, onSelect, label }: { parts: Part[]; activeId: string; onSelect: (id: string) => void; label?: string }) {
  const t = useTranslations('parts');
  const [open, setOpen] = useState(false);
  const foldable = parts.length > PART_FOLD_OVER;
  const shown = foldable && !open ? visibleParts(parts, activeId) : parts;
  return (
    <div className={styles.tabs} role="group" aria-label={label ?? t('pick')}>
      {shown.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`${styles.tab} ${p.id === activeId ? styles.tabActive : ''}`}
          aria-pressed={p.id === activeId}
          onClick={() => onSelect(p.id)}
        >
          {p.name || t('unnamed')} <small>×{p.qty}</small>
        </button>
      ))}
      {foldable && (
        <button type="button" className={`${styles.tab} ${styles.tabMore}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? t('foldLess') : t('foldMore', { n: parts.length - shown.length })}
        </button>
      )}
    </div>
  );
}

/** 둘레뜨기: 기본 단 시작 자리 — 시작 줄의 «오른쪽에서 N코째부터» 와 같은 값 (글이 원본, 칸은 그 글을 고친다) */
function StartFromField({ value, max, hasStart, onChange }: { value: number; max: number; hasStart: boolean; onChange: (n: number) => void }) {
  const t = useTranslations('parts');
  const [draft, setDraft] = useState<string | null>(null);
  const set = (n: number) => {
    setDraft(null);
    if (!Number.isFinite(n)) return;
    const v = Math.max(1, Math.min(max, Math.round(n)));
    if (v !== value) onChange(v);
  };
  return (
    <div className={styles.startFrom}>
      <label htmlFor="start-from" className={styles.startFromLabel} data-tip={t('startFromTip')}>
        {t('startFrom')}
      </label>
      {hasStart ? (
        <span className={styles.startFromCtl}>
          {t('startFromRight')}
          <Stepper value={value} min={1} max={max} onStep={set} decLabel={t('startFromDec')} incLabel={t('startFromInc')}>
            <Input
              id="start-from"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              value={draft ?? String(value)}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => draft != null && set(Number(draft))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') set(Number(draft ?? value));
                if (e.key === 'Escape') setDraft(null);
              }}
              className={styles.startFromInput}
            />
          </Stepper>
          {t('startFromUnit', { max })}
        </span>
      ) : (
        <span className={styles.startFromNone}>{t('startFromNoStart')}</span>
      )}
    </div>
  );
}

/** 둘레뜨기: 한 줄 그리기 — 가운데 생략 / 모두 그리기, 생략이면 기둥 양옆 코 수 (보기만 바뀜, 파츠마다 기억) */
function AroundViewField({ view, keep, onChange }: { view: AroundView; keep: number; onChange: (patch: Partial<Part>) => void }) {
  const t = useTranslations('parts');
  const setKeep = (n: number) => {
    const v = Math.max(2, Math.min(6, n));
    if (v !== keep) onChange({ foldKeep: v });
  };
  return (
    <div className={styles.startFrom}>
      <span className={styles.startFromLabel} data-tip={t('aroundViewTip')}>
        {t('aroundView')}
      </span>
      <Segmented
        fill
        label={t('aroundView')}
        value={view}
        onChange={(v) => onChange({ aroundView: v })}
        options={[
          { value: 'fold', label: t('aroundFold') },
          { value: 'full', label: t('aroundFull') },
        ]}
      />
      {view === 'fold' && (
        <span className={styles.startFromCtl}>
          {t('foldKeep')}
          <Stepper value={keep} min={2} max={6} onStep={setKeep} decLabel={t('foldKeepDec')} incLabel={t('foldKeepInc')}>
            <b className={styles.foldKeepNum}>{keep}</b>
          </Stepper>
          {t('foldKeepUnit')}
        </span>
      )}
    </div>
  );
}
