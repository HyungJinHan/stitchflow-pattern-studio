'use client';

import { ChevronDown } from 'lucide-react';
import { startTransition, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { useStoredState } from '@/hooks/useStoredState';
import type { WorkInfo } from '@/lib/crochet/types';
import { cleanInfo, infoPeek, joinSize, onlyNumber, SIZE_UNITS, splitSize, type SizeUnit } from '@/lib/workInfo';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GaugeBox } from './GaugeBox';
import { DateField } from './DateField';
import { keepOldDate, parseLooseDate } from '@/lib/workDate';
import type { Gauge, SizeResult } from '@/lib/crochet/gauge';
import styles from './Studio.module.css';
import panel from '@/components/editor/Panel.module.css';

/** 접었는지는 기기에 기억한다 (완성 사진 칸과 같은 방식) */
const FOLD_KEY = 'stitchflow:infoCardOpen';

type Key = keyof WorkInfo;

/** 왼쪽 패널 「작품 정보」 칸 — 실 · 바늘 · 크기 · 게이지 · 뜬 날 · 메모 (목업 2). 도안 「저장」 때 작품과 함께 저장 */
export function InfoCard({
  info,
  onChange,
  gauge,
  size,
  partLabel,
}: {
  info: WorkInfo | undefined;
  onChange: (next: WorkInfo | undefined) => void;
  /** 게이지 칸을 읽은 값 · 지금 파츠 크기 (게이지 칸 아래 상자) */
  gauge: Gauge | null;
  size: SizeResult | null;
  partLabel: string;
}) {
  const t = useTranslations('info');
  const [open, setOpen] = useStoredState(FOLD_KEY, false, (raw) => (raw === '0' ? false : raw === '1' ? true : undefined), (v) => (v ? '1' : '0'));
  // 입력은 이 칸의 상태로 바로 그리고, 작품(편집기 전체)에는 급하지 않은 갱신으로 넘긴다.
  // 작품 정보를 바꿀 때마다 도식 · 도안 칸까지 다시 그려져 한 글자에 수백 ms 걸리던 것을 타자와 떼어 놓는다.
  const [draft, setDraft] = useState(info);
  const sent = useRef(info);
  useEffect(() => {
    // 되돌리기 · 다른 작품 열기처럼 밖에서 바뀐 값만 받아 온다 (내가 보낸 값이 돌아온 것은 무시)
    if (info !== sent.current) {
      sent.current = info;
      setDraft(info);
    }
  }, [info]);
  const v = draft ?? {};
  const set = (k: Key, value: string) => setMany({ [k]: value });
  const setMany = (patch: Partial<WorkInfo>) => {
    const next = cleanInfo({ ...v, ...patch });
    setDraft(next);
    sent.current = next;
    startTransition(() => onChange(next));
  };
  const field = (k: Key, max = 100, cls = '') => (
    <Input
      id={`info-${k}`}
      className={`${styles.infoInput} ${cls}`}
      value={v[k] ?? ''}
      maxLength={max}
      placeholder={t(`ph.${k}`)}
      aria-label={t(`label.${k}`)}
      onChange={(e) => set(k, e.target.value)}
    />
  );
  // 날짜를 고르면 «YYYY-MM-DD» 로 저장. 예전에 글로 적어 날짜로 못 읽던 값은 메모 끝으로 옮겨 잃지 않게 한다
  const pickDate = (k: 'started' | 'finished', iso: string) => {
    const old = v[k]?.trim();
    const patch: Partial<WorkInfo> = { [k]: iso };
    if (old && !parseLooseDate(old)) patch.memo = keepOldDate(v.memo, t('oldDate', { label: t(`label.${k}`) }), old);
    setMany(patch);
  };
  const dateField = (k: 'started' | 'finished', align: 'left' | 'right') => (
    <DateField id={`info-${k}`} value={v[k]} label={t(`label.${k}`)} placeholder={t(`ph.${k}`)} align={align} onPick={(iso) => pickDate(k, iso)} />
  );
  // 완성 크기: 숫자 칸 + 단위(cm · m). 저장은 «10cm» 글 그대로라 접은 줄 · 링크 화면은 바뀌지 않는다.
  // 숫자 칸 전에 적은 글(«지름 10cm»)은 고치는 순간 메모 끝으로 옮겨 잃지 않게 한다
  const sz = splitSize(v.size);
  const setSize = (num: string, unit: SizeUnit) => {
    const patch: Partial<WorkInfo> = { size: joinSize(num, unit) };
    if (!sz.plain && v.size) patch.memo = keepOldDate(v.memo, t('oldDate', { label: t('label.size') }), v.size.trim());
    setMany(patch);
  };
  const peek = infoPeek(draft);

  return (
    <section className={panel.section}>
      <button type="button" className={styles.workHead} aria-expanded={open} aria-controls="info-card-body" onClick={() => setOpen(!open)}>
        <b className={styles.workTitle}>{t('title')}</b>
        {!open && (
          <span className={styles.workPeek}>
            {v.yarnColor && <span className={styles.infoDot} style={{ background: v.yarnColor }} aria-hidden />}
            <span className={styles.infoPeekText}>{peek || t('peekEmpty')}</span>
          </span>
        )}
        <span className={styles.workToggle}>
          {t(open ? 'fold' : 'unfold')} <ChevronDown className={styles.workChevron} aria-hidden />
        </span>
      </button>
      {open && (
        <div id="info-card-body" className={styles.info}>
          <label className={styles.infoLabel} htmlFor="info-yarn">{t('label.yarn')}</label>
          <div className={styles.infoPair}>
            <div className={styles.infoYarn}>
              <label className={styles.infoSwatch} data-empty={!v.yarnColor || undefined} style={v.yarnColor ? { background: v.yarnColor } : undefined} data-tip={t('colorTip')}>
                <input type="color" value={v.yarnColor ?? '#f3e9d2'} aria-label={t('label.yarnColor')} onChange={(e) => set('yarnColor', e.target.value)} />
              </label>
              {field('yarn', 100, styles.infoYarnInput)}
            </div>
            {field('yarnAmount', 30, styles.infoAmount)}
          </div>
          <label className={styles.infoLabel} htmlFor="info-hook">{t('label.hook')}</label>
          {field('hook')}
          <label className={styles.infoLabel} htmlFor="info-size">{t('label.size')}</label>
          <div className={styles.infoPair}>
            <Input
              id="info-size"
              className={styles.infoInput}
              value={sz.num}
              inputMode="decimal"
              maxLength={8}
              placeholder={t('ph.size')}
              aria-label={t('label.size')}
              title={sz.plain ? undefined : t('sizeRawTip', { old: v.size ?? '' })}
              onChange={(e) => setSize(onlyNumber(e.target.value), sz.unit)}
            />
            <Select value={sz.unit} onValueChange={(u) => setSize(sz.num, u as SizeUnit)}>
              <SelectTrigger size="sm" className={`${styles.infoUnit} bg-secondary text-xs text-foreground`} aria-label={t('unit')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SIZE_UNITS.map((u) => (
                  <SelectItem key={u} value={u}>
                    {u}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className={styles.infoLabel} htmlFor="info-gauge">{t('label.gauge')}</label>
          {field('gauge')}
          {v.gauge?.trim() && <GaugeBox gauge={gauge} size={size} partLabel={partLabel} />}
          <label className={styles.infoLabel} htmlFor="info-started">{t('label.dates')}</label>
          <div className={styles.infoPair}>
            {dateField('started', 'left')}
            {dateField('finished', 'right')}
          </div>
          <label className={styles.infoLabel} htmlFor="info-memo">{t('label.memo')}</label>
          <textarea
            id="info-memo"
            className={styles.infoMemo}
            value={v.memo ?? ''}
            maxLength={1000}
            rows={2}
            placeholder={t('ph.memo')}
            onChange={(e) => set('memo', e.target.value)}
          />
          <p className={styles.infoNote}>{t('note')}</p>
        </div>
      )}
    </section>
  );
}
