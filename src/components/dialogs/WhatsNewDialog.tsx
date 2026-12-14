'use client';

import { LATEST_RELEASE, RELEASES, SECTION_TITLE, type Release } from '@/lib/releases';
import { Dialog } from './Dialog';

function formatDate(d: string): string {
  const [y, m, day] = d.split('-').map(Number);
  return `${y}년 ${m}월 ${day}일`;
}

function ReleaseBlock({ r }: { r: Release }) {
  return (
    <article className="flex flex-col gap-3">
      <header className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h3 className="m-0 text-[15px] font-bold">v{r.version}</h3>
        <span className="text-[14px] font-semibold">{r.title}</span>
        {r === LATEST_RELEASE && (
          <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-primary">최신</span>
        )}
        <time dateTime={r.date} className="ml-auto text-xs text-muted-foreground">
          {formatDate(r.date)}
        </time>
      </header>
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
    </article>
  );
}

/** 도움말 → «새 소식»: 릴리스 노트(src/lib/releases.ts)를 최신부터 보여 준다 */
export function WhatsNewDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="새 소식" medium>
      <div className="flex flex-col gap-6">
        {RELEASES.map((r, i) => (
          <div key={r.version} className={i > 0 ? 'border-t border-border pt-5' : undefined}>
            <ReleaseBlock r={r} />
          </div>
        ))}
      </div>
    </Dialog>
  );
}
