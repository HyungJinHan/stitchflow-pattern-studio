'use client';

import { LATEST_RELEASE, MAX_IN_APP, RELEASES, RELEASES_URL, SECTION_TITLE, type Release } from '@/lib/releases';
import { Dialog } from './Dialog';
import { useTranslations } from 'next-intl';


function ReleaseHead({ r }: { r: Release }) {
  const t = useTranslations('news');
  const [y, m, d] = r.date.split('-').map(Number);
  return (
    <span className="flex flex-1 flex-wrap items-baseline gap-x-2 gap-y-1">
      <h3 className="m-0 text-[15px] font-bold">v{r.version}</h3>
      <span className="text-[14px] font-semibold">{r.title}</span>
      {r === LATEST_RELEASE && (
        <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-primary">{t('latest')}</span>
      )}
      <time dateTime={r.date} className="ml-auto text-xs text-muted-foreground">
        {t('date', { y, m, d })}
      </time>
    </span>
  );
}

function ReleaseBody({ r }: { r: Release }) {
  return (
    <div className="flex flex-col gap-3 pt-3">
      {r.intro && <p className="m-0 text-muted-foreground">{r.intro}</p>}
      {r.sections.map((s) => (
        <section key={s.kind} className="flex flex-col gap-1.5">
          <h4 className="m-0 text-[13px] font-bold">{SECTION_TITLE[s.kind]}</h4>
          <ul className="m-0 flex list-disc flex-col gap-1 pl-5 leading-relaxed">
            {s.items.map((it, i) => (
              <li key={i}>
                {it.title && <b className="font-semibold">{it.title}: </b>}
                {it.text}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * 도움말 → «새 소식»: 릴리스 노트(src/lib/releases.ts)를 최신부터 보여 준다 (12-14 형진님 결정)
 *  - 최신 버전만 펼쳐 두고, 이전 버전은 제목 한 줄 — 누르면 펼친다 (앱 업데이트 내역 화면에서 흔한 방식)
 *  - 앱에는 최근 MAX_IN_APP 개까지만, 그보다 오래된 소식은 GitHub 릴리스 링크로
 */
export function WhatsNewDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations('news');
  const shown = RELEASES.slice(0, MAX_IN_APP);
  const hidden = RELEASES.length - shown.length;
  return (
    <Dialog open={open} onClose={onClose} title={t('title')} medium>
      <div className="flex flex-col">
        {shown.map((r, i) => (
          <details key={r.version} open={i === 0} className={`group ${i > 0 ? 'border-t border-border' : ''} py-3 first:pt-0`}>
            <summary className="-mx-1 flex cursor-pointer list-none items-baseline gap-2 rounded-md px-1 outline-none hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
              <span aria-hidden className="w-3 shrink-0 text-sm text-muted-foreground transition-transform group-open:rotate-90">
                ▸
              </span>
              <ReleaseHead r={r} />
            </summary>
            <div className="pl-5">
              <ReleaseBody r={r} />
            </div>
          </details>
        ))}
      </div>
      <p className="m-0 mt-2 border-t border-border pt-3 text-xs text-muted-foreground">
        {hidden > 0 ? t('more', { count: hidden }) : ''}
        <a href={RELEASES_URL} target="_blank" rel="noreferrer" className="text-primary no-underline hover:underline">
          {t('all')}
        </a>
      </p>
    </Dialog>
  );
}
