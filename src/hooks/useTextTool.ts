'use client';

import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useTranslations } from 'next-intl';
import type { TextTool } from '@/components/chart/NoteLayer';
import { measureNote } from '@/lib/client/noteMeasure';
import { newId } from '@/lib/crochet/presets';
import { alignNote, NOTE_MAX, NOTE_SIZE, putNote, removeNote, resizeNote, tenth } from '@/lib/crochet/notes';
import type { ChartNote, Part } from '@/lib/crochet/types';

type Look = Pick<ChartNote, 'size' | 'color' | 'bold' | 'italic' | 'align'>;

/** 도식의 「글자 넣기」 — 고른 글자 · 치고 있는 글자 · 다음에 넣을 글자의 모양 */
export function useTextTool(
  part: Part | null,
  record: (id: string, patch: Partial<Part>, label?: string, merge?: string) => void,
  show: (msg: string) => void,
) {
  const t = useTranslations('text');
  const [on, setOnState] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<ChartNote | null>(null);
  const [look, setLook] = useState<Look>({ size: NOTE_SIZE.start });
  const notes = part?.notes;
  const saved = (id: string | null) => notes?.find((n) => n.id === id) ?? null;

  useEffect(() => {
    setSelected(null);
    setEditing(null);
  }, [part?.id, on]);
  // 치는 동안 실행 취소를 하면 입력 칸도 되돌린 글자를 따라간다
  useEffect(() => {
    if (!editing) return;
    const now = notes?.find((n) => n.id === editing.id);
    if (now) {
      if (now !== editing) setEditing(now);
    } else if (editing.text.trim()) {
      setEditing(null);
      setSelected(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes]);

  const current = editing ?? saved(selected);
  const put = (note: ChartNote, label: string, merge?: string) => {
    if (editing?.id === note.id) setEditing(note);
    if (part && (note.text.trim() || saved(note.id))) record(part.id, { notes: putNote(notes, note) }, label, merge && `${note.id}:${merge}`);
  };
  /** 고른 글자에, 없으면 다음에 넣을 글자에 */
  const restyle = (patch: Partial<Look>, make: (n: ChartNote) => ChartNote, merge?: string) => {
    setLook((l) => ({ ...l, ...patch }));
    if (current) put(make(current), t('styleLabel'), merge);
  };
  const edit = (id: string) => {
    const note = saved(id);
    // 아이폰은 누른 그 순간에 커서를 넣어야 자판이 올라온다
    if (note) flushSync(() => setEditing(note));
  };
  const remove = () => {
    if (!current || !part) return;
    if (saved(current.id)) record(part.id, { notes: removeNote(notes, current.id) }, t('delete'));
    setEditing(null);
    setSelected(null);
  };

  // Delete 로 고른 글자 지우기 · Esc 로 고르기 풀기 (글을 쓰는 중이면 그대로 둔다)
  useEffect(() => {
    if (!on || !selected || editing) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target;
      if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (document.querySelector('[data-slot=dialog-content], [role=alertdialog]')) return;
      if (e.key === 'Escape') setSelected(null);
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        remove();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const size = current?.size ?? look.size;
  return {
    on,
    setOn: setOnState,
    editing,
    current,
    size,
    color: current ? current.color : look.color,
    bold: !!(current ?? look).bold,
    italic: !!(current ?? look).italic,
    align: (current ?? look).align,
    /** 빈 곳을 누르면 고른 것을 풀고, 고른 것이 없으면 그 자리에 새 글자 */
    press: (at: { x: number; y: number }) => {
      if (selected) {
        setSelected(null);
        setEditing(null);
        return;
      }
      if ((notes?.length ?? 0) >= NOTE_MAX) {
        show(t('limit', { max: NOTE_MAX }));
        return;
      }
      const note: ChartNote = { id: newId(), text: '', x: tenth(at.x), y: tenth(at.y + look.size * 0.35), ...look };
      flushSync(() => {
        setSelected(note.id);
        setEditing(note);
      });
    },
    type: (text: string) => editing && put({ ...editing, text }, t('label'), 'text'),
    finish: (text: string) => {
      if (editing && text !== editing.text) put({ ...editing, text }, t('label'), 'text');
      if (!text.trim()) setSelected(null);
      setEditing(null);
    },
    remove,
    setSize: (n: number) => {
      const next = Math.max(NOTE_SIZE.min, Math.min(NOTE_SIZE.max, n));
      restyle({ size: next }, (note) => resizeNote(note, next, measureNote), 'size');
    },
    setColor: (color: string | undefined) => restyle({ color }, (note) => ({ ...note, color }), 'color'),
    setBold: (bold: boolean) => restyle({ bold: bold || undefined }, (note) => ({ ...note, bold: bold || undefined })),
    setItalic: (italic: boolean) => restyle({ italic: italic || undefined }, (note) => ({ ...note, italic: italic || undefined })),
    setAlign: (align: ChartNote['align']) => restyle({ align }, (note) => alignNote(note, align, measureNote)),
    tool: on
      ? ({
          selected,
          editing: editing?.id ?? null,
          onSelect: setSelected,
          onEdit: edit,
          onChange: (note, what) => {
            if (what === 'size') setLook((l) => ({ ...l, size: note.size }));
            put(note, t(what === 'size' ? 'styleLabel' : 'moveLabel'));
          },
        } satisfies TextTool)
      : null,
  };
}
