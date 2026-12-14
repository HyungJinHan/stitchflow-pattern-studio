'use client';

import { Button } from '@/components/ui/button';
import { Fragment, useEffect, useRef } from 'react';
import { StitchGlyph } from '@/components/chart/StitchGlyph';
import { GUIDE_SECTIONS, GUIDE_WARNINGS } from '@/lib/crochet/guide';
import { STITCHES, STITCH_GROUPS, aliasesOf, glyphHeight } from '@/lib/crochet/stitches';
import type { StitchId } from '@/lib/crochet/types';
import { Dialog } from './Dialog';
import styles from './GuideDialog.module.css';

export type GuideTopic = 'top' | 'warnings';

interface Props {
  open: boolean;
  onClose: () => void;
  /** 예시를 도안 입력란에 넣는다 */
  onInsert: (code: string) => void;
  /** 열 때 처음 보여줄 곳 */
  topic?: GuideTopic;
}

const TOC = [
  ...GUIDE_SECTIONS.map((s) => ({ id: s.id, title: s.short })),
  { id: 'stitches', title: '코 이름' },
  { id: 'warnings', title: '경고가 뜰 때' },
];

function countNote(sym: StitchId): string {
  const s = STITCHES[sym];
  if (!s.counted) return '콧수에 안 셈';
  if (s.consume === 1 && s.produce === 1) return '1코 → 1코';
  return `${s.consume}코에 떠서 ${s.produce}코`;
}

/** 서술형 도안 작성법 매뉴얼 */
export function GuideDialog({ open, onClose, onInsert, topic = 'top' }: Props) {
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const el = body.current;
    if (!el) return;
    requestAnimationFrame(() => {
      if (topic === 'top') el.scrollTop = 0;
      else el.querySelector(`#guide-${topic}`)?.scrollIntoView({ block: 'start' });
    });
  }, [open, topic]);

  const jump = (id: string) => body.current?.querySelector(`#guide-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });

  return (
    <Dialog open={open} onClose={onClose} title="서술형 도안 작성법" wide>
      <nav className={styles.toc}>
        {TOC.map((t) => (
          <button key={t.id} type="button" className={styles.tocItem} onClick={() => jump(t.id)}>
            {t.title}
          </button>
        ))}
      </nav>

      <div ref={body} className={styles.body}>
        {GUIDE_SECTIONS.map((sec) => (
          <section key={sec.id} id={`guide-${sec.id}`} className={styles.section}>
            <h3>{sec.title}</h3>
            <ul>
              {sec.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {sec.examples.map((ex) => (
              <div key={ex.code} className={styles.example}>
                <pre>{ex.code}</pre>
                <div className={styles.exampleSide}>
                  {ex.note && <span className={styles.note}>{ex.note}</span>}
                  <Button variant="outline" size="sm" type="button" onClick={() => onInsert(ex.code)} title="도안 입력란의 커서 자리에 넣습니다">
                    + 넣기
                  </Button>
                </div>
              </div>
            ))}
          </section>
        ))}

        <section id="guide-stitches" className={styles.section}>
          <h3>코 이름</h3>
          <p className={styles.lead}>아래 이름 중 아무거나 쓰면 됩니다. 띄어쓰기는 상관없습니다.</p>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>기호</th>
                <th>코</th>
                <th>이렇게 적어도 됩니다</th>
                <th>콧수</th>
              </tr>
            </thead>
            <tbody>
              {STITCH_GROUPS.map((g) => (
                <Fragment key={g.id}>
                  <tr className={styles.groupRow}>
                    <th colSpan={4}>{g.title}</th>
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
                        {aliasesOf(sym).join(' · ')}
                        {sym === 'sc' && ' · (이랑뜨기 = 뒷이랑 짧은뜨기)'}
                      </td>
                      <td className={styles.count}>{countNote(sym)}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </section>

        <section id="guide-warnings" className={styles.section}>
          <h3>경고가 뜰 때</h3>
          {GUIDE_WARNINGS.map((w) => (
            <div key={w.message} className={styles.warning}>
              <div className={styles.warnMsg}>{w.message}</div>
              <p>{w.why}</p>
              <p>
                <b>고치는 법</b> {w.fix}
              </p>
              {w.wrong && (
                <div className={styles.compare}>
                  <div>
                    <span className={styles.bad}>틀린 예</span>
                    <pre>{w.wrong}</pre>
                  </div>
                  <div>
                    <span className={styles.good}>고친 예</span>
                    <pre>{w.right}</pre>
                  </div>
                </div>
              )}
            </div>
          ))}
        </section>
      </div>
    </Dialog>
  );
}
