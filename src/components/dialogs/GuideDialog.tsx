'use client';

import { BrandMark } from '@/components/common/BrandMark';
import { Button } from '@/components/ui/button';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { StitchGlyph } from '@/components/chart/StitchGlyph';
import { APP_CHAPTERS, APP_SECTIONS, GUIDE_CHAPTERS, GUIDE_SECTIONS, GUIDE_WARNINGS, type GuideChapter, type GuideSection } from '@/lib/crochet/guide';
import { Compass } from 'lucide-react';
import { STITCHES, STITCH_GROUPS, aliasesOf, glyphHeight } from '@/lib/crochet/stitches';
import { englishName } from '@/lib/crochet/english';
import type { StitchId } from '@/lib/crochet/types';
import { Dialog } from './Dialog';
import styles from './GuideDialog.module.css';
import { useTranslations } from 'next-intl';
import { IconText, LineIcon } from '@/components/common/LineIcon';

export type GuideTopic = 'top' | 'warnings' | 'stitches';
export type GuideBook = 'pattern' | 'app';

interface Props {
  open: boolean;
  onClose: () => void;
  /** 예시를 도안 입력란에 넣는다 — 창이 닫히고 포커스 가두기가 풀린 뒤에 부른다 (그래야 입력란이 되돌리기 기록에 남긴다). 없으면 «+ 넣기» 를 숨긴다 */
  onInsert?: (code: string) => void;
  /** pattern = 서술형 도안 작성법 · app = 앱 사용법 (12-21 목업 4: 매뉴얼 나누기) */
  book?: GuideBook;
  /** 열 때 처음 보여줄 곳 */
  topic?: GuideTopic;
}

const EXTRA_TITLES: Record<string, string> = { stitches: '코 이름', warnings: '경고가 뜰 때' };
const SECTION_BY_ID = new Map([...GUIDE_SECTIONS, ...APP_SECTIONS].map((sec) => [sec.id, sec]));
const shortOf = (id: string) => SECTION_BY_ID.get(id)?.short ?? EXTRA_TITLES[id] ?? id;

type TocEntry = { id: string; chapter: string };
const tocOf = (chapters: GuideChapter[]): TocEntry[] => chapters.flatMap((ch) => ch.sections.map((id) => ({ id, chapter: ch.id })));
/** 책마다 대목차 · 중목차(순서대로 — 읽는 곳 표시에 쓴다) */
const BOOKS: Record<GuideBook, { chapters: GuideChapter[]; toc: TocEntry[] }> = {
  pattern: { chapters: GUIDE_CHAPTERS, toc: tocOf(GUIDE_CHAPTERS) },
  app: { chapters: APP_CHAPTERS, toc: tocOf(APP_CHAPTERS) },
};

function countNote(sym: StitchId): string {
  const s = STITCHES[sym];
  if (!s.counted) return '콧수에 안 셈';
  if (s.consume === 1 && s.produce === 1) return '1코 → 1코';
  return `${s.consume}코에 떠서 ${s.produce}코`;
}

/** 서술형 도안 작성법 매뉴얼 — 노션 문서처럼: 왼쪽 목차(읽는 곳 표시) · 강조 상자 · 코드 블록 · 접는 목록 */
export function GuideDialog({ open, onClose, onInsert, topic = 'top', book = 'pattern' }: Props) {
  const { chapters, toc: TOC } = BOOKS[book];
  const tg = useTranslations('guideUi');
  const body = useRef<HTMLDivElement>(null);
  /** «+ 넣기» 로 고른 예시 — 창이 닫힌 뒤 넣는다 */
  const pending = useRef<string | null>(null);
  const pick = (code: string) => {
    pending.current = code;
    onClose();
  };
  const [active, setActive] = useState(TOC[0].id);
  useEffect(() => setActive(TOC[0].id), [TOC]);
  /** 목차를 눌러 움직이는 동안은 누른 곳을 그대로 표시 */
  const pinned = useRef(0);
  /** 휴대폰 — 아래에서 올라오는 목차 시트 */
  const [sheet, setSheet] = useState(false);

  // 지금 읽는 섹션 — 본문 위쪽 1/4 지점을 지난 마지막 섹션
  const spy = useCallback(() => {
    const el = body.current;
    if (!el || Date.now() < pinned.current) return;
    const line = el.getBoundingClientRect().top + el.clientHeight * 0.25;
    let cur = TOC[0].id;
    for (const t of TOC) {
      const sec = el.querySelector<HTMLElement>(`#guide-${t.id}`);
      if (sec && sec.getBoundingClientRect().top <= line) cur = t.id;
    }
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) cur = TOC[TOC.length - 1].id;
    setActive(cur);
  }, [TOC]);

  useEffect(() => {
    if (!open) return;
    setSheet(false);
    requestAnimationFrame(() => {
      const el = body.current;
      if (!el) return;
      if (topic === 'top') el.scrollTop = 0;
      else el.querySelector(`#guide-${topic}`)?.scrollIntoView({ block: 'start' });
      spy();
    });
  }, [open, topic, spy]);

  const chapterIndex = Math.max(0, chapters.findIndex((c) => c.sections.includes(active)));

  /** 중목차 id 를 표시하고, target(없으면 그 중목차)으로 스크롤 */
  const jump = (id: string, target = id) => {
    setActive(id);
    pinned.current = Date.now() + 900;
    body.current?.querySelector(`#guide-${target}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={tg(book === 'app' ? 'appTitle' : 'title')}
      wide
      fullOnMobile
      onCloseAutoFocus={(e) => {
        const code = pending.current;
        pending.current = null;
        if (code == null || !onInsert) return;
        e.preventDefault();
        onInsert(code);
      }}
    >
      <div className={styles.layout}>
        <nav className={styles.toc} aria-label={tg('toc')}>
          <div className={styles.tocLabel}>{tg('toc')}</div>
          <TocList chapters={chapters} toc={TOC} active={active} onPick={jump} />
        </nav>

        {/* 휴대폰 — 지금 읽는 곳 · 목차 버튼 */}
        <div className={styles.mbar}>
          <span className={styles.crumb}>
            {chapterIndex + 1}. {chapters[chapterIndex].title}
            <span aria-hidden> › </span>
            <b>{shortOf(active)}</b>
          </span>
          <button type="button" className={styles.mtoc} onClick={() => setSheet(true)} aria-haspopup="dialog" aria-expanded={sheet}>
            {tg('tocButton')}
          </button>
        </div>
        {sheet && (
          <div className={styles.sheetBack} onClick={() => setSheet(false)}>
            <div className={styles.sheet} role="dialog" aria-label={tg('toc')} onClick={(e) => e.stopPropagation()}>
              <div className={styles.grip} aria-hidden />
              <div className={styles.sheetTitle}>{tg('toc')}</div>
              <TocList
                chapters={chapters}
                toc={TOC}
                active={active}
                onPick={(id, target) => {
                  setSheet(false);
                  jump(id, target);
                }}
              />
            </div>
          </div>
        )}

        <div ref={body} className={styles.body} onScroll={spy}>
          <header className={styles.page}>
            <BrandMark size={48} className={styles.pageIcon} />
            <h2 className={styles.pageTitle}>{book === 'app' ? '앱 사용법' : '서술형 도안 작성법'}</h2>
            <p className={styles.pageLead}>
              {book === 'app'
                ? <IconText text="화면 곳곳의 버튼과 기능을 다루는 법입니다. 도안 글을 적는 규칙은 서술형 도안 칸의 📖 «작성법» 에서 봅니다." />
                : '한 줄에 한 단씩 글로 적으면 도식으로 그려 줍니다. 예시의 «+ 넣기» 를 누르면 도안 입력란에 바로 들어갑니다.'}
            </p>
            {book === 'pattern' && (
              <p className={styles.moved}>
                <Compass className={styles.movedIcon} aria-hidden />
                <span>
                  화면 다루는 법(넣기 메뉴 · 도식 고치기 · 내 기호 등)은 <b>도움말 › 앱 사용법</b> 에 있어요.
                </span>
              </p>
            )}
          </header>

          {chapters.map((ch, i) => (
            <div key={ch.id} className={styles.chapter}>
              <div id={`guide-ch-${ch.id}`} className={styles.chapterHead}>
                <h2>
                  <LineIcon e={ch.icon} /> {i + 1}. {ch.title}
                </h2>
                <p>{ch.lead}</p>
              </div>
              {ch.sections.map((id) => {
                if (id === 'stitches') return <Stitches key={id} />;
                if (id === 'warnings') return <Warnings key={id} />;
                const sec = SECTION_BY_ID.get(id);
                return sec ? <Section key={id} sec={sec} onInsert={onInsert ? pick : undefined} /> : null;
              })}
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  );
}

/** 목차 — 대목차 아래 중목차 (PC 왼쪽 · 휴대폰 시트 같이 씀) */
function TocList({ chapters, toc, active, onPick }: { chapters: GuideChapter[]; toc: TocEntry[]; active: string; onPick: (id: string, target?: string) => void }) {
  const activeChapter = toc.find((t) => t.id === active)?.chapter;
  return chapters.map((ch, i) => (
    <div key={ch.id} className={styles.tocGroup}>
      <button type="button" className={styles.tocChapter} aria-current={activeChapter === ch.id ? 'true' : undefined} onClick={() => onPick(ch.sections[0], `ch-${ch.id}`)}>
        <span className={styles.tocIcon} aria-hidden>
          <LineIcon e={ch.icon} />
        </span>
        {i + 1}. {ch.title}
      </button>
      {ch.sections.map((id) => (
        <button key={id} type="button" className={styles.tocItem} aria-current={active === id ? 'true' : undefined} onClick={() => onPick(id)}>
          {shortOf(id)}
          {SECTION_BY_ID.get(id)?.isNew && <NewBadge />}
        </button>
      ))}
    </div>
  ));
}

function Callout({ icon, tone = 'info', children }: { icon: string; tone?: 'info' | 'warn'; children: React.ReactNode }) {
  return (
    <div className={styles.callout} data-tone={tone}>
      <span className={styles.calloutIcon} aria-hidden>
        <LineIcon e={icon} />
      </span>
      <p>{children}</p>
    </div>
  );
}

/** 새 기능 표시 — 제목 글자가 아니라 따로 붙은 뱃지로 보이게 (12-21 형진님) */
export function NewBadge() {
  return <span className={styles.newBadge}>NEW</span>;
}

function Section({ sec, onInsert }: { sec: GuideSection; onInsert?: (code: string) => void }) {
  const tg = useTranslations('guideUi');
  return (
    <section id={`guide-${sec.id}`} className={styles.section}>
      <h3>
        {sec.title}
        {sec.isNew && <NewBadge />}
      </h3>
      {sec.callout && (
        <Callout icon={sec.callout.icon} tone={sec.callout.tone}>
          <IconText text={sec.callout.text} />
        </Callout>
      )}
      <ul>
        {sec.points.map((p) => (
          <li key={p}><IconText text={p} /></li>
        ))}
      </ul>
      {sec.examples.map((ex) => (
        <div key={ex.code} className={styles.code}>
          <div className={styles.codeBar}>
            <span className={styles.note}>{ex.note ?? tg('example')}</span>
            {onInsert && (
              <Button variant="ghost" size="sm" type="button" className={styles.insert} onClick={() => onInsert(ex.code)} data-tip={tg('insertTip')}>
                {tg('insert')}
              </Button>
            )}
          </div>
          <pre>{ex.code}</pre>
        </div>
      ))}
      {sec.compare?.map((c) => (
        <div key={c.wrong} className={styles.compareBox}>
          {c.note && <div className={styles.note}>{c.note}</div>}
          <div className={styles.compare}>
            <div>
              <span className={styles.bad}>{tg('bad')}</span>
              <pre>{c.wrong}</pre>
            </div>
            <div>
              <span className={styles.good}>{tg('good')}</span>
              <pre>{c.right}</pre>
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}

function Stitches() {
  const tg = useTranslations('guideUi');
  return (
    <section id="guide-stitches" className={styles.section}>
      <h3>코 이름</h3>
      <Callout icon="💡">아래 이름 중 아무거나 쓰면 됩니다. 띄어쓰기는 상관없습니다. 영어 도안은 «영어» 칸의 약자(sc · inc · sc2tog …)와 Rnd · MR · BLO 를 그대로 읽습니다.</Callout>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>{tg('th.symbol')}</th>
              <th>{tg('th.stitch')}</th>
              <th>{tg('th.aliases')}</th>
              <th>{tg('th.english')}</th>
              <th>{tg('th.count')}</th>
            </tr>
          </thead>
          <tbody>
            {STITCH_GROUPS.map((g) => (
              <Fragment key={g.id}>
                <tr className={styles.groupRow}>
                  <th colSpan={5}>{g.title}</th>
                </tr>
                {g.syms.map((sym) => (
                  <tr key={sym}>
                    <td>
                      <svg width="28" height="28" viewBox="-14 -14 28 28" aria-hidden>
                        <StitchGlyph sym={sym} h={glyphHeight(sym, true)} spread={11} />
                      </svg>
                    </td>
                    <td className={styles.name}>{STITCHES[sym].name}</td>
                    <td className={styles.aliases}>
                      {aliasesOf(sym).filter((a) => !/^[a-z]+$/.test(a)).join(' · ')}
                      {sym === 'sc' && ' · (이랑뜨기 = 뒷이랑 짧은뜨기)'}
                    </td>
                    <td className={styles.english}>{englishName(sym) ?? ''}</td>
                    <td className={styles.count}>{countNote(sym)}</td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Warnings() {
  const tg = useTranslations('guideUi');
  return (
    <section id="guide-warnings" className={styles.section}>
      <h3>경고가 뜰 때</h3>
      <p className={styles.lead}>경고 문구를 누르면 원인과 고치는 법이 펼쳐집니다. 서술형 도안에서는 줄 왼쪽 <LineIcon e="⚠" /> 를 누르면 그 줄의 경고가 바로 보이고, 상태줄의 빨간 «<LineIcon e="⚠" /> 오류 N ›»(콧수가 틀린 줄) · 주황 «<LineIcon e="⚠" /> 주의 N ›»(콧수는 맞지만 확인할 줄)을 누르면 그 종류의 다음 줄로 옮겨 갑니다. 작품 목록 카드에도 같은 두 표시가 나옵니다.</p>
      {GUIDE_WARNINGS.map((w) => (
        <details key={w.message} className={styles.toggle}>
          <summary>
            <span className={styles.warnMsg}><IconText text={w.message} /></span>
          </summary>
          <div className={styles.toggleBody}>
            <p>{w.why}</p>
            <p>
              <b>{tg('fix')}</b> <IconText text={w.fix} />
            </p>
            {w.wrong && (
              <div className={styles.compare}>
                <div>
                  <span className={styles.bad}>{tg('bad')}</span>
                  <pre>{w.wrong}</pre>
                </div>
                <div>
                  <span className={styles.good}>{tg('good')}</span>
                  <pre>{w.right}</pre>
                </div>
              </div>
            )}
          </div>
        </details>
      ))}
    </section>
  );
}
