'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { baselineIn, measureNote, noteWeight } from '@/lib/client/noteMeasure';
import { leftShare, NOTE_LINE, NOTE_TEXT_MAX } from '@/lib/crochet/notes';
import type { ChartNote } from '@/lib/crochet/types';
import styles from './Studio.module.css';

const BASE = 16;
/** 이만큼(ms) 손을 멈추면 도식에 옮긴다 — 한 글자마다 옮기면 도식 전체를 다시 그려 입력이 늦다 */
const PAUSE = 400;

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
  onFinish: (text: string) => void;
}) {
  const t = useTranslations('text');
  const ref = useRef<HTMLTextAreaElement>(null);
  const [, redraw] = useState(0);
  const [text, setText] = useState(note.text);
  /** 도식에 아직 옮기지 않은 글자 */
  const waiting = useRef<string | null>(null);
  const timer = useRef(0);
  // 실행 취소처럼 밖에서 글자가 바뀌면 따라간다
  useEffect(() => {
    if (waiting.current === null) setText(note.text);
  }, [note.text]);
  const latest = useRef({ onType, onFinish, text });
  latest.current = { onType, onFinish, text };
  const send = () => {
    window.clearTimeout(timer.current);
    const next = waiting.current;
    waiting.current = null;
    if (next !== null) latest.current.onType(next);
  };
  const finish = () => {
    window.clearTimeout(timer.current);
    const next = waiting.current ?? latest.current.text;
    waiting.current = null;
    latest.current.onFinish(next);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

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
    const lines = (text || t('placeholder')).split('\n');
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

  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || e.target === ref.current) return;
      // 크기 · 색 버튼은 지금까지 친 글자에 적용한다
      if (e.target.closest('[data-textbar]')) flushSync(send);
      else finish();
    };
    const again = () => redraw((n) => n + 1);
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('resize', again);
    return () => {
      window.removeEventListener('pointerdown', away, true);
      window.removeEventListener('resize', again);
    };
    // 부를 것은 모두 latest 에서 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <textarea
      ref={ref}
      className={styles.textInput}
      value={text}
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
      onChange={(e) => {
        setText(e.target.value);
        waiting.current = e.target.value;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(send, PAUSE);
      }}
      onKeyDown={(e) => {
        // 저장 · 실행 취소 단축키는 지금까지 친 글자까지
        if ((e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) flushSync(send);
        if (e.key !== 'Escape' || e.nativeEvent.isComposing) return;
        e.stopPropagation();
        finish();
      }}
    />
  );
}
