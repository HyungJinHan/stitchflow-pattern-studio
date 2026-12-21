import { Fragment, type ReactNode, type SVGProps } from 'react';
import {
  BookOpen, Camera, Folder, Lightbulb, Monitor, NotebookPen, Paintbrush, PencilLine, PenTool, Pin, Puzzle,
  Search, Settings, Smile, Sparkles, Star, Trash2, TriangleAlert, type LucideIcon,
} from 'lucide-react';

/** 털실 공 — 선 아이콘 모음에 털실이 없어 같은 굵기(2)로 따로 그린 것 */
export function YarnIcon({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`lucide ${className ?? ''}`} aria-hidden {...rest}>
      <circle cx="11" cy="10" r="8" />
      <path d="M5 5.5c3.5 1 7 4 9.5 11" />
      <path d="M8.5 2.5c3 2 6 5.5 8 11" />
      <path d="M3.2 9.5c3 1.5 5.5 4 7 8.4" />
      <path d="M14 18c2 2 5 3 8 2" />
    </svg>
  );
}

/** 예전에 이모지로 적던 표시 → 선 아이콘 (글자 높이 · 글자 색을 따른다) */
const ICONS: Record<string, LucideIcon | typeof YarnIcon> = {
  '🧶': YarnIcon, '📖': BookOpen, '🔍': Search, '💡': Lightbulb, '📝': NotebookPen, '⚙': Settings, '⚠': TriangleAlert,
  '✏': PencilLine, '✍': PenTool, '📁': Folder, '📷': Camera, '🖌': Paintbrush, '🗑': Trash2, '📌': Pin,
  '🫧': Sparkles, '🧸': Smile, '🧩': Puzzle, '🖥': Monitor, '⭐': Star,
};
const RE = new RegExp(`(${Object.keys(ICONS).join('|')})\uFE0F?`, 'gu');

/** 이모지 한 글자를 선 아이콘으로. 모르는 글자는 그대로 */
export function LineIcon({ e, className }: { e: string; className?: string }) {
  const C = ICONS[e.replace('\uFE0F', '')];
  if (!C) return <>{e}</>;
  return <C className={`inline-block size-[1.05em] align-[-0.15em] shrink-0 ${className ?? ''}`} aria-hidden />;
}

/** 글 속 이모지를 선 아이콘으로 바꿔 그린다 (안내 문구 · 경고 문구) */
export function IconText({ text }: { text: string }): ReactNode {
  if (!RE.test(text)) return text;
  RE.lastIndex = 0;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(RE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(<LineIcon key={m.index} e={m[1]} />);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out.map((x, i) => <Fragment key={i}>{x}</Fragment>)}</>;
}

/** 문자열 안에 선 아이콘으로 바뀌는 이모지가 있는지 (테스트용) */
export const hasIconEmoji = (s: string) => new RegExp(RE.source, 'u').test(s);
