'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { baselineIn, measureNote, noteWeight } from '@/lib/client/noteMeasure';
import { leftShare, NOTE_LINE, NOTE_TEXT_MAX } from '@/lib/crochet/notes';
import type { ChartNote } from '@/lib/crochet/types';
import styles from './Studio.module.css';

const BASE = 16;

/** 도식 위 그 자리에 바로 치는 칸. 글자 넣기 줄이 아닌 다른 곳을 누르면 끝난다 */
export function TextInput({
  note,
  svgRef,
  stageRef,
  onType,
  onFinish,
}: {
  note: ChartNote;
  svgRef: RefObject<SVGSVGElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  onType: (text: string) => void;
  onFinish: () => void;
}) {
  const t = useTranslations('text');
  const ref = useRef<HTMLTextAreaElement>(null);
  const [, redraw] = useState(0);

  // 도식 배율 · 자리가 바뀔 때마다 글자가 그려질 자리에 맞춘다
  useLayoutEffect(() => {
    const el = ref.current;
    const stage = stageRef.current;
    const ctm = svgRef.current?.getScreenCTM();
    if (!el || !stage || !ctm) return;
    const p = new DOMPoint(note.x, note.y).matrixTransform(ctm);
    const box = stage.getBoundingClientRect();
    const k = (note.size * ctm.a) / BASE;
    const at16 = { ...note, size: BASE };
    const lines = (note.text || t('placeholder')).split('\n');
    const w = Math.ceil(Math.max(...lines.map((l) => measureNote(l, at16)))) + 1;
    const lh = BASE * NOTE_LINE;
    el.style.width = `${w}px`;
    el.style.height = `${lines.length * lh}px`;
    el.style.left = `${p.x - box.left - stage.clientLeft + stage.scrollLeft - (w * leftShare(note.align) + 1) * k}px`;
    el.style.top = `${p.y - box.top - stage.clientTop + stage.scrollTop - baselineIn(note, BASE, lh) * k}px`;
    el.style.transform = `scale(${k})`;
  });

  useLayoutEffect(() => {
    const el = ref.current;
    el?.focus({ preventScroll: true });
    el?.setSelectionRange(el.value.length, el.value.length);
  }, [note.id]);

  const finish = useRef(onFinish);
  finish.current = onFinish;
  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (e.target instanceof Element && !e.target.closest('[data-textbar]') && e.target !== ref.current) finish.current();
    };
    const again = () => redraw((n) => n + 1);
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('resize', again);
    return () => {
      window.removeEventListener('pointerdown', away, true);
      window.removeEventListener('resize', again);
    };
  }, []);

  return (
    <textarea
      ref={ref}
      className={styles.textInput}
      value={note.text}
      maxLength={NOTE_TEXT_MAX}
      placeholder={t('placeholder')}
      aria-label={t('input')}
      wrap="off"
      spellCheck={false}
      style={{
        color: note.color ?? 'var(--ink)',
        fontWeight: noteWeight(note),
        fontStyle: note.italic ? 'italic' : undefined,
        lineHeight: NOTE_LINE,
        textAlign: note.align ?? 'center',
      }}
      onChange={(e) => onType(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.nativeEvent.isComposing) return;
        e.stopPropagation();
        onFinish();
      }}
    />
  );
}
