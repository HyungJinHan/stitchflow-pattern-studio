'use client';

import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import { CopyPre } from './CopyPre';
import s from './Inquiry.module.css';

/**
 * 글은 GitHub 처럼 마크다운으로 보여 준다 (표 · 체크박스 · 줄바꿈 그대로).
 * HTML 태그는 그리지 않는다(react-markdown 기본) — «현재 도안» 같은 <details> 첨부는 따로 꺼내 보여 준다.
 */
export function MarkdownText({ text }: { text: string }) {
  return (
    <div className={s.md}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
          pre: ({ node: _node, children }) => <CopyPre>{children}</CopyPre>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
