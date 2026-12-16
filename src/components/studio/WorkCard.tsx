'use client';

import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Project } from '@/lib/crochet/types';
import styles from './Studio.module.css';
import panel from '@/components/editor/Panel.module.css';

/** 왼쪽 패널 맨 위 «작품» 칸 — 완성 사진은 작품의 일부라 여기서 바로 보이게 */
export function WorkCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const src = project.thumbUrl ?? project.photoUrl;
  return (
    <section className={panel.section}>
      <div className={panel.sectionTitle}>
        <span>완성 사진</span>
      </div>
      <div className={styles.work}>
        <button type="button" className={styles.workThumb} onClick={onOpen} data-tip="완성 사진 크게 보기 · 바꾸기">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={`${project.title} 완성 사진`} />
          ) : (
            <Camera className="size-5" />
          )}
        </button>
        <div className={styles.workInfo}>
          {src ? '도안 인쇄 때 함께 나와요' : '아직 사진이 없어요'}
          <Button variant="outline" size="sm" onClick={onOpen}>
            {src ? '보기 · 바꾸기' : '사진 올리기'}
          </Button>
        </div>
      </div>
    </section>
  );
}
