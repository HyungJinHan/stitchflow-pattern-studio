'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ChartCanvas } from '@/components/chart/ChartCanvas';
import type { ProjectSummary } from '@/lib/client/api';
import { computeLayout } from '@/lib/crochet/layout';
import { parsePattern } from '@/lib/crochet/parser';
import { SHAPE_LABEL } from '@/lib/crochet/presets';
import styles from './Gallery.module.css';

const PARTS_SHOWN = 4;
export const nf = new Intl.NumberFormat('ko-KR');

/** 작품 카드 한 장: 사진(또는 도안 미리보기) · 파츠 요약 · 삭제 */
export function ProjectCard({ item, onRemove }: { item: ProjectSummary; onRemove: (item: ProjectSummary) => void }) {
  return (
    <li className={styles.card}>
      <Link href={`/projects/${item.id}`} className={styles.cardLink} aria-label={`${item.title} 열기`}>
        <Thumb item={item} />
        <div className={styles.body}>
          <div className={styles.titleRow}>
            <h2 className={styles.title}>{item.title}</h2>
            {item.digest.hasError && (
              <span className={styles.warn} data-tip="콧수가 맞지 않는 단이 있습니다">
                ⚠ 확인 필요
              </span>
            )}
          </div>
          <p className={styles.meta}>
            파츠 {item.digest.kinds}종 · 조각 {item.digest.pieces}개 · 약 {nf.format(item.digest.totalStitches)}코
          </p>
          <ul className={styles.parts}>
            {item.digest.parts.slice(0, PARTS_SHOWN).map((x) => (
              <li key={x.id} className={x.hasError ? styles.partErr : undefined}>
                <span className={styles.partName}>
                  {x.name}
                  {x.qty > 1 && <b> ×{x.qty}</b>}
                </span>
                <span className={styles.partInfo}>
                  {SHAPE_LABEL[x.shape]} · {x.rounds}단 · 마지막 {x.lastStitches}코
                </span>
              </li>
                    ))}
                    {item.digest.parts.length > PARTS_SHOWN && (
                      <li className={styles.more}>외 {item.digest.parts.length - PARTS_SHOWN}개 파츠</li>
                    )}
                  </ul>
                  <time className={styles.date} dateTime={item.updatedAt}>
                    {new Date(item.updatedAt).toLocaleDateString('ko-KR')} 수정
                  </time>
                </div>
              </Link>
              <button className={styles.del} data-tip="작품 삭제" aria-label={`${item.title} 삭제`} onClick={() => onRemove(item)}>
                ✕
              </button>
            </li>
  );
}

/** 완성 사진이 있으면 사진, 없으면 첫 파츠의 기호 도안 미리보기 */
function Thumb({ item }: { item: ProjectSummary }) {
  const layout = useMemo(() => {
    if (item.photoUrl || !item.preview) return null;
    try {
      return computeLayout(parsePattern(item.preview.text), { shape: item.preview.shape, join: item.preview.join });
    } catch {
      return null;
    }
  }, [item.photoUrl, item.preview]);

  if (item.photoUrl) {
    return (
      <div className={styles.thumb}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 로그인 쿠키가 필요한 비공개 사진이라 next/image 최적화를 쓰지 않는다 */}
        <img src={item.thumbUrl ?? item.photoUrl} alt={`${item.title} 완성 사진`} loading="lazy" />
        <span className={styles.thumbTag}>📷 완성 사진</span>
      </div>
    );
  }
  return (
    <div className={`${styles.thumb} ${styles.thumbChart}`}>
      {layout && layout.rounds.length > 0 ? (
        <ChartCanvas layout={layout} colors={item.preview?.colors ?? {}} interactive={false} />
      ) : (
        <span className={styles.noPreview}>도안 없음</span>
      )}
      {item.digest.parts[0] && <span className={styles.thumbTag}>도안 · {item.digest.parts[0].name}</span>}
    </div>
  );
}
