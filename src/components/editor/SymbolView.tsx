'use client';

import { useTranslations } from 'next-intl';
import { StitchGlyph } from '@/components/chart/StitchGlyph';
import { symbolSegments } from '@/lib/crochet/parser';
import { STITCHES, glyphHeight } from '@/lib/crochet/stitches';
import styles from './SymbolView.module.css';
import { IconText } from '@/components/common/LineIcon';

interface Props {
  text: string;
  /** 줄을 누르면 「글자」 보기의 그 줄로 */
  onEditLine: (line: number) => void;
}

/** 크게 벌어지는 무늬 기호는 조금 크게 */
const BIG = new Set(['dc_v', 'shell5', 'shell_ch', 'pine7', 'xdc', 'fpdc_x', 'bpdc_x']);

/**
 * 서술형 도안 「기호」 보기 (문의 #40, 12-15 형진님 목업 확정)
 * 뜨기 이름 · 기호를 도식과 같은 기호 그림으로 바꿔 보여 준다. 단 번호 · 반복 · 콧수 · 그 밖의 말은 글자 그대로.
 * 보기 전용 — 원문은 바뀌지 않고, 고칠 때는 「글자」 보기에서 고친다.
 */
export function SymbolView({ text, onEditLine }: Props) {
  const t = useTranslations('editor');
  const lines = text.split('\n');
  const empty = lines.every((l) => !l.trim());
  return (
    <div className={styles.view} aria-label={t('symbolViewLabel')}>
      {empty && <p className={styles.empty}>{t('symbolEmpty')}</p>}
      {lines.map((line, i) => {
        const segs = symbolSegments(line);
        if (!segs.length) return null;
        return (
          <button key={i} type="button" className={styles.line} onClick={() => onEditLine(i)} data-tip={t('symbolEditTip')}>
            {segs.map((s, j) => {
              if (s.kind !== 'sym') {
                return (
                  <span key={j} className={styles[s.kind]}>
                    {s.text}
                  </span>
                );
              }
              const size = BIG.has(s.sym) ? 34 : 26;
              return (
                <span key={j} className={styles.glyph} data-tip={`${s.loop === 'back' ? '뒷이랑 ' : s.loop === 'front' ? '앞이랑 ' : ''}${STITCHES[s.sym].name}`}>
                  <svg width={size} height={size} viewBox="-15 -15 30 30" aria-label={STITCHES[s.sym].name}>
                    <StitchGlyph sym={s.sym} h={glyphHeight(s.sym)} spread={12} loop={s.loop} />
                  </svg>
                </span>
              );
            })}
          </button>
        );
      })}
      <p className={styles.hint}><IconText text={t('symbolHint')} /></p>
    </div>
  );
}
