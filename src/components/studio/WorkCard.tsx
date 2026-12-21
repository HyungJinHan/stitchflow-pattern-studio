'use client';

import { Camera, ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useStoredState } from '@/hooks/useStoredState';
import { api } from '@/lib/client/api';
import type { Project } from '@/lib/crochet/types';
import { SHOWCASE_INTRO_MAX, type Showcase } from '@/lib/showcase';
import styles from './Studio.module.css';
import panel from '@/components/editor/Panel.module.css';

/** 접었는지는 기기에 기억한다 (작품마다가 아니라 한 번 접으면 다른 작품도) — 12-19 목업 17 */
const FOLD_KEY = 'stitchflow:workCardOpen';

/** 왼쪽 패널 맨 위 «작품» 칸 — 완성 사진은 작품의 일부라 여기서 바로 보이게 */
export function WorkCard({ project, onOpen, onShowcase }: { project: Project; onOpen: () => void; onShowcase: (s: Showcase | null) => void }) {
  const src = project.thumbUrl ?? project.photoUrl;
  const t = useTranslations('work');
  const [open, setOpen] = useStoredState(FOLD_KEY, true, (raw) => (raw === '0' ? false : raw === '1' ? true : undefined), (v) => (v ? '1' : '0'));
  const shown = !!project.showcase?.on && !!project.photoUrl;
  return (
    <section className={panel.section}>
      <button type="button" className={styles.workHead} aria-expanded={open} aria-controls="work-card-body" onClick={() => setOpen(!open)}>
        <b className={styles.workTitle}>{t('title')}</b>
        {!open && (
          <span className={styles.workPeek}>
            <span className={styles.workPeekThumb}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {src ? <img src={src} alt="" /> : <Camera className="size-3" />}
            </span>
            {t(src ? 'peekPhoto' : 'peekNoPhoto')} · {t(shown ? 'peekShopOn' : 'peekShopOff')}
          </span>
        )}
        <span className={styles.workToggle}>
          {t(open ? 'fold' : 'unfold')} <ChevronDown className={styles.workChevron} aria-hidden />
        </span>
      </button>
      {open && (
      <div id="work-card-body">
      <div className={styles.work}>
        <button type="button" className={styles.workThumb} onClick={onOpen} data-tip={t('thumbTip')}>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={t('photoAlt', { title: project.title })} />
          ) : (
            <Camera className="size-5" />
          )}
        </button>
        <div className={styles.workInfo}>
          {src ? t('hasPhoto') : t('noPhoto')}
          <Button variant="outline" size="sm" onClick={onOpen}>
            {src ? t('view') : t('upload')}
          </Button>
        </div>
      </div>
      <ShowcaseBox project={project} onChange={onShowcase} />
      </div>
      )}
    </section>
  );
}

/** «공방 사이트에 보이기» — 누르는 즉시 저장한다 (도안 «저장» 과 따로) */
function ShowcaseBox({ project, onChange }: { project: Project; onChange: (s: Showcase | null) => void }) {
  const t = useTranslations('work');
  const on = !!project.showcase?.on && !!project.photoUrl;
  const savedIntro = project.showcase?.intro ?? '';
  const [intro, setIntro] = useState(savedIntro);
  const [busy, setBusy] = useState(false);
  useEffect(() => setIntro(savedIntro), [savedIntro]);

  const put = async (next: Showcase, done: string) => {
    setBusy(true);
    try {
      const p = await api.setShowcase(project.id, next);
      onChange(p.showcase ?? null);
      toast.success(done);
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : t('showcaseFail'));
      setIntro(savedIntro);
    } finally {
      setBusy(false);
    }
  };

  const saveIntro = () => {
    const next = intro.trim();
    if (next !== savedIntro) void put({ on, intro: next }, t('showcaseSaved'));
  };

  return (
    <div className={styles.showcase} data-on={on || undefined}>
      <label className={styles.showcaseRow}>
        <span className={styles.showcaseText}>
          <b>{t('showcase')}</b>
          <span>{project.photoUrl ? t('showcaseHelp') : t('showcaseNeedPhoto')}</span>
        </span>
        <Switch
          checked={on}
          disabled={busy || !project.photoUrl}
          onCheckedChange={(v) => void put({ on: v, intro: intro.trim() }, v ? t('showcaseOn') : t('showcaseOff'))}
        />
      </label>
      {on && (
        <div className={styles.showcaseMore}>
          <label className={styles.showcaseLabel} htmlFor="showcase-intro">
            {t('showcaseIntro')} <span>{t('showcaseIntroHint', { max: SHOWCASE_INTRO_MAX })}</span>
          </label>
          <input
            id="showcase-intro"
            className={styles.showcaseInput}
            value={intro}
            maxLength={SHOWCASE_INTRO_MAX}
            placeholder={t('showcaseIntroPlaceholder')}
            disabled={busy}
            onChange={(e) => setIntro(e.target.value)}
            onBlur={saveIntro}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') {
                setIntro(savedIntro);
                e.currentTarget.blur();
              }
            }}
          />
          <a className={styles.showcaseLink} href={`/shop#work-${project.id}`} target="_blank" rel="noreferrer">
            {t('showcaseView')} ↗
          </a>
        </div>
      )}
    </div>
  );
}
