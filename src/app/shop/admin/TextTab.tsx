'use client';
import { useId } from 'react';
import { ChevronDown, Moon, Sun } from 'lucide-react';
import type { DayNight, ShopTexts, TextItem } from '@/lib/shopSite';
import styles from './admin.module.css';

function Field({ label, value, onChange, rows, hint, max = 300, optional, icon }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string; max?: number; optional?: boolean; icon?: React.ReactNode }) {
  const id = useId();
  const common = { id, value, maxLength: max, required: !optional, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {icon} {label}
        {optional && <em>비워도 돼요</em>}
      </label>
      {rows ? <textarea {...common} rows={rows} /> : <input {...common} />}
      {hint && <small>{hint}</small>}
    </div>
  );
}

function Pair({ label, value, onChange, rows }: { label: string; value: DayNight; onChange: (v: DayNight) => void; rows?: number }) {
  return (
    <div className={styles.pair}>
      <div className={styles.pairHead}>{label}</div>
      <Field label="낮" icon={<Sun aria-hidden />} value={value.day} rows={rows} onChange={(day) => onChange({ ...value, day })} />
      <Field label="밤" icon={<Moon aria-hidden />} value={value.night} rows={rows} optional onChange={(night) => onChange({ ...value, night })} />
    </div>
  );
}

function Items({ items, onChange }: { items: TextItem[]; onChange: (v: TextItem[]) => void }) {
  const set = (i: number, patch: Partial<TextItem>) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return items.map((it, i) => (
    <div key={i} className={styles.pair}>
      <Field label={`${i + 1}. 이름`} value={it.title} max={60} onChange={(title) => set(i, { title })} />
      <Field label="설명" value={it.text} optional onChange={(text) => set(i, { text })} />
    </div>
  ));
}

function Group({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className={styles.group} open={open}>
      <summary>
        {title} <ChevronDown aria-hidden />
      </summary>
      {children}
    </details>
  );
}

/** 공방 글 — 공방 사이트에 나오는 차례대로 */
export function TextTab({ texts: t, onChange }: { texts: ShopTexts; onChange: (t: ShopTexts) => void }) {
  const set = <K extends keyof ShopTexts>(k: K, patch: Partial<ShopTexts[K]>) => onChange({ ...t, [k]: { ...t[k], ...patch } });
  return (
    <>
      <div className={styles.lead}>
        <h1>공방 글</h1>
        <p>공방 사이트에 나오는 글을 고쳐요. 밤 문구를 비우면 밤에도 낮 문구가 나와요.</p>
      </div>
      <Group title="첫 화면" open>
        <Field label="작은 제목" value={t.hero.kicker} max={60} onChange={(kicker) => set('hero', { kicker })} />
        <Field label="큰 제목" value={t.hero.title} max={120} rows={3} hint="줄을 바꾸면 화면에서도 줄이 바뀌어요" onChange={(title) => set('hero', { title })} />
        <Field label="소개" value={t.hero.lead} rows={2} optional onChange={(lead) => set('hero', { lead })} />
      </Group>
      <Group title="공방 소개 (사진 칸)">
        <Field label="작은 제목" value={t.gallery.kicker} max={60} onChange={(kicker) => set('gallery', { kicker })} />
        <Field label="큰 제목" value={t.gallery.title} max={80} onChange={(title) => set('gallery', { title })} />
        <Field label="한 줄 설명" value={t.gallery.lead} max={120} optional onChange={(lead) => set('gallery', { lead })} />
      </Group>
      <Group title="만드는 것">
        <Field label="큰 제목" value={t.make.title} max={80} onChange={(title) => set('make', { title })} />
        <Items items={t.make.items} onChange={(items) => set('make', { items })} />
      </Group>
      <Group title="코바늘 클래스">
        <Pair label="제목" value={t.klass.title} onChange={(title) => set('klass', { title })} />
        <Pair label="글" rows={3} value={t.klass.lead} onChange={(lead) => set('klass', { lead })} />
        <Items items={t.klass.steps} onChange={(steps) => set('klass', { steps })} />
      </Group>
      <Group title="공방 이야기">
        <Pair label="제목" value={t.story.title} onChange={(title) => set('story', { title })} />
        <Pair label="글" rows={4} value={t.story.body} onChange={(body) => set('story', { body })} />
      </Group>
      <Group title="오시는 길">
        <Pair label="안내" rows={3} value={t.visit.note} onChange={(note) => set('visit', { note })} />
      </Group>
    </>
  );
}
