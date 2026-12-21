'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Link2 } from 'lucide-react';
import { useMemo } from 'react';
import { ChartCanvas } from '@/components/chart/ChartCanvas';
import type { ProjectSummary } from '@/lib/client/api';
import { layoutPart } from '@/lib/crochet/layout';
import { parsePattern } from '@/lib/crochet/parser';
import { previewContext } from '@/lib/crochet/summary';
import { useCustomSymbols } from '@/hooks/useCustomSymbols';
import { useLocale, useTranslations } from 'next-intl';
import styles from './Gallery.module.css';
import { IconText } from '@/components/common/LineIcon';

const PARTS_SHOWN = 4;
export const nf = new Intl.NumberFormat('ko-KR');

/** 작품 카드 한 장: 사진(또는 도안 미리보기) · 파츠 요약 · 삭제 */
export function ProjectCard({ item, onRemove }: { item: ProjectSummary; onRemove: (item: ProjectSummary) => void }) {
  const t = useTranslations('gallery');
  const tc = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();
  const sh = item.shares;
  // 카드 전체가 작품으로 가는 링크라, 알약은 링크 안의 글로 두고 눌렀을 때 링크 창까지 열어 준다
  const openShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    router.push(`/projects/${item.id}?share=1`);
  };
  return (
    <li className={styles.card}>
      <Link href={`/projects/${item.id}`} className={styles.cardLink} aria-label={t('open', { title: item.title })}>
        <Thumb item={item} />
        <div className={styles.body}>
          <div className={styles.titleRow}>
            <h2 className={styles.title}>{item.title}</h2>
            {item.digest.errors > 0 && (
              <span className={styles.err} data-tip={t('errorTip')}>
                <IconText text={t('errorCount', { count: item.digest.errors })} />
              </span>
            )}
            {item.digest.warns > 0 && (
              <span className={styles.warn} data-tip={t('warnTip')}>
                <IconText text={t('warnCount', { count: item.digest.warns })} />
              </span>
            )}
          </div>
          <p className={styles.meta}>
            {t('meta', { kinds: item.digest.kinds, pieces: item.digest.pieces, stitches: nf.format(item.digest.totalStitches) })}
          </p>
          <ul className={styles.parts}>
            {item.digest.parts.slice(0, PARTS_SHOWN).map((x) => (
              <li key={x.id} className={x.errors > 0 ? styles.partErr : x.warns > 0 ? styles.partWarn : undefined}>
                <span className={styles.partName}>
                  {x.name}
                  {x.qty > 1 && <b> ×{x.qty}</b>}
                </span>
                <span className={styles.partInfo}>
                  {t('partInfo', { shape: tc(`shape.${x.shape}`), rounds: x.rounds, last: x.lastStitches })}
                </span>
              </li>
                    ))}
                    {item.digest.parts.length > PARTS_SHOWN && (
                      <li className={styles.more}>{t('moreParts', { count: item.digest.parts.length - PARTS_SHOWN })}</li>
                    )}
                  </ul>
          {/* 수정 날짜와 같은 줄 오른쪽에 보기 전용 링크 알약 */}
          <div className={styles.cardFoot}>
            <time className={styles.date} dateTime={item.updatedAt}>
              {t('updated', { date: new Date(item.updatedAt).toLocaleDateString(locale) })}
            </time>
            {sh && (
              <span
                role="button"
                tabIndex={0}
                className={`${styles.shareChip} ${sh.on ? '' : styles.shareOff}`}
                data-tip={sh.on ? t('shareTip', { count: sh.on }) : t('shareOffTip')}
                onClick={openShare}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openShare(e as unknown as React.MouseEvent); }}
              >
                <Link2 size={12} strokeWidth={2} aria-hidden />
                {sh.on ? t('shareCount', { count: sh.on }) : t('shareOff')}
              </span>
            )}
          </div>
                </div>
              </Link>
              <button className={styles.del} data-tip={t('deleteTip')} aria-label={t('deleteLabel', { title: item.title })} onClick={() => onRemove(item)}>
                ✕
              </button>
            </li>
  );
}

/** 완성 사진이 있으면 사진, 없으면 첫 파츠의 기호 도안 미리보기 */
function Thumb({ item }: { item: ProjectSummary }) {
  const t = useTranslations('gallery');
  // 내 기호 목록을 불러오면 미리보기를 다시 그린다
  const { version } = useCustomSymbols();
  const layout = useMemo(() => {
    if (item.photoUrl || !item.preview) return null;
    try {
      return layoutPart(parsePattern(item.preview.text, previewContext(item.preview)), item.preview);
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.photoUrl, item.preview, version]);

  if (item.photoUrl) {
    return (
      <div className={styles.thumb}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 로그인 쿠키가 필요한 비공개 사진이라 next/image 최적화를 쓰지 않는다 */}
        <img src={item.thumbUrl ?? item.photoUrl} alt={t('photoAlt', { title: item.title })} loading="lazy" />
        <span className={styles.thumbTag}><IconText text={t('photoTag')} /></span>
      </div>
    );
  }
  return (
    <div className={`${styles.thumb} ${styles.thumbChart}`}>
      {layout && layout.rounds.length > 0 ? (
        <ChartCanvas layout={layout} colors={item.preview?.colors ?? {}} interactive={false} />
      ) : (
        <span className={styles.noPreview}>{t('noPreview')}</span>
      )}
      {item.digest.parts[0] && <span className={styles.thumbTag}>{t('previewTag', { name: item.digest.parts[0].name })}</span>}
    </div>
  );
}
