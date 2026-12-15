'use client';

import { Bold, Code, Heading, Italic, Link, List, ListChecks, ListOrdered, Quote, type LucideIcon } from 'lucide-react';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Hint } from '@/components/common/Hint';
import { useIsMac } from '@/hooks/useIsMac';
import { applyEdit, formatEdit, type FormatKind } from '@/lib/client/markdownFormat';
import { cn } from '@/lib/utils';
import { MarkdownText } from './MarkdownText';
import s from './Inquiry.module.css';

/**
 * 문의 글 편집기 (GitHub 댓글 편집기 방식, 12-15 형진님)
 *  - «작성 | 미리보기» 탭: 미리보기는 올라간 뒤와 같은 모습(마크다운)
 *  - 편집 도구: 제목 · 굵게 · 기울임 · 인용 · 코드 · 링크 · 목록 · 번호 목록 · 할 일 목록
 *  - 단축키: ⌘/Ctrl + B 굵게 · I 기울임 · K 링크 (· onSubmit 이 있으면 Enter 로 보내기)
 */

const TOOLS: { kind: FormatKind; icon: LucideIcon; label: string; key?: string; gap?: boolean }[] = [
  { kind: 'heading', icon: Heading, label: '제목' },
  { kind: 'bold', icon: Bold, label: '굵게', key: 'B' },
  { kind: 'italic', icon: Italic, label: '기울임', key: 'I' },
  { kind: 'quote', icon: Quote, label: '인용', gap: true },
  { kind: 'code', icon: Code, label: '코드' },
  { kind: 'link', icon: Link, label: '링크', key: 'K' },
  { kind: 'ul', icon: List, label: '목록', gap: true },
  { kind: 'ol', icon: ListOrdered, label: '번호 목록' },
  { kind: 'task', icon: ListChecks, label: '할 일 목록' },
];

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  /** 답글 칸처럼 작게 (내용에 맞춰 늘어남) */
  compact?: boolean;
  /** ⌘/Ctrl + Enter */
  onSubmit?: () => void;
  disabled?: boolean;
}

export function MarkdownEditor({ value, onChange, placeholder, maxLength, compact, onSubmit, disabled }: Props) {
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const ref = useRef<HTMLTextAreaElement>(null);
  const mac = useIsMac();
  const mod = mac ? '⌘' : 'Ctrl+';

  const apply = (kind: FormatKind) => {
    const ta = ref.current;
    if (!ta) return;
    const edit = formatEdit(ta.value, ta.selectionStart, ta.selectionEnd, kind);
    ta.focus();
    ta.setSelectionRange(edit.from, edit.to);
    // execCommand 로 넣으면 브라우저 실행 취소(⌘Z)가 그대로 된다 — 안 되는 브라우저는 직접 바꾼다
    const ok = typeof document.execCommand === 'function' && document.execCommand('insertText', false, edit.insert);
    if (!ok) onChange(applyEdit(ta.value, edit));
    requestAnimationFrame(() => ta.setSelectionRange(edit.selStart, edit.selEnd));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    if (e.key === 'Enter' && onSubmit) {
      e.preventDefault();
      onSubmit();
      return;
    }
    const t = TOOLS.find((x) => x.key && x.key.toLowerCase() === e.key.toLowerCase() && !e.shiftKey);
    if (t) {
      e.preventDefault();
      apply(t.kind);
    }
  };

  return (
    <div className={cn(s.editor, compact && s.editorCompact)}>
      <div className={s.editorBar}>
        <div className={s.editorTabs} role="tablist" aria-label="글 쓰기">
          {(['write', 'preview'] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={s.editorTab} onClick={() => setTab(t)}>
              {t === 'write' ? '작성' : '미리보기'}
            </button>
          ))}
        </div>
        {tab === 'write' && (
          <div className={s.editorTools} role="toolbar" aria-label="꾸미기">
            {TOOLS.map((t) => (
              <Hint key={t.kind} label={t.label} shortcut={t.key ? `${mod}${t.key}` : undefined}>
                <button
                  type="button"
                  className={cn(s.editorTool, t.gap && s.editorGap)}
                  aria-label={t.label}
                  disabled={disabled}
                  // 누를 때 글 칸의 선택이 풀리지 않게
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => apply(t.kind)}
                >
                  <t.icon />
                </button>
              </Hint>
            ))}
          </div>
        )}
      </div>
      {tab === 'write' ? (
        <Textarea
          ref={ref}
          className={cn(
            'rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0',
            compact ? 'field-sizing-content max-h-40 min-h-16 resize-none' : 'field-sizing-fixed min-h-[170px] resize-y',
          )}
          placeholder={placeholder}
          rows={compact ? 2 : 8}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      ) : (
        <div className={cn(s.editorPreview, compact ? s.editorPreviewCompact : null)}>
          {value.trim() ? <MarkdownText text={value} /> : <p className={s.editorEmpty}>미리 볼 내용이 없어요</p>}
        </div>
      )}
    </div>
  );
}
