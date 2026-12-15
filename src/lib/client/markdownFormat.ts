// 문의 글 편집 도구 (GitHub 댓글 편집기 방식) — 선택한 글에 마크다운 꾸밈을 넣고 뺀다.
// 순수 함수: 글 · 선택 범위를 받아 «바꿀 범위 + 넣을 글 + 바뀐 뒤 선택 범위» 를 돌려준다.

export type FormatKind = 'heading' | 'bold' | 'italic' | 'quote' | 'code' | 'link' | 'ul' | 'ol' | 'task';

export interface Edit {
  /** text 의 [from, to) 를 insert 로 바꾼다 */
  from: number;
  to: number;
  insert: string;
  /** 바뀐 뒤 선택 범위 */
  selStart: number;
  selEnd: number;
}

const WRAP: Partial<Record<FormatKind, [string, string, string]>> = {
  // [앞, 뒤, 선택이 없을 때 넣는 자리 글]
  bold: ['**', '**', '굵게'],
  italic: ['_', '_', '기울임'],
  code: ['`', '`', '코드'],
};

function wrap(text: string, s: number, e: number, open: string, close: string, placeholder: string): Edit {
  const sel = text.slice(s, e);
  // 이미 감싸져 있으면 벗긴다 (선택 바깥에 붙은 경우)
  if (text.slice(s - open.length, s) === open && text.slice(e, e + close.length) === close) {
    return { from: s - open.length, to: e + close.length, insert: sel, selStart: s - open.length, selEnd: e - open.length };
  }
  const body = sel || placeholder;
  return { from: s, to: e, insert: open + body + close, selStart: s + open.length, selEnd: s + open.length + body.length };
}

/** 선택이 걸친 줄 전체 범위 */
function lineRange(text: string, s: number, e: number): [number, number] {
  const from = text.lastIndexOf('\n', s - 1) + 1;
  const endNl = text.indexOf('\n', e > s && text[e - 1] === '\n' ? e - 1 : e);
  return [from, endNl === -1 ? text.length : endNl];
}

const PREFIX: Partial<Record<FormatKind, { add: (i: number) => string; re: RegExp }>> = {
  heading: { add: () => '### ', re: /^#{1,6} / },
  quote: { add: () => '> ', re: /^> ?/ },
  ul: { add: () => '- ', re: /^[-*+] (?!\[[ xX]\] )/ },
  ol: { add: (i) => `${i + 1}. `, re: /^\d+\. / },
  task: { add: () => '- [ ] ', re: /^[-*+] \[[ xX]\] / },
};

function prefixLines(text: string, s: number, e: number, kind: FormatKind): Edit {
  const p = PREFIX[kind]!;
  const [from, to] = lineRange(text, s, e);
  const lines = text.slice(from, to).split('\n');
  const all = lines.every((l) => p.re.test(l));
  const out = all ? lines.map((l) => l.replace(p.re, '')) : lines.map((l, i) => p.add(i) + l);
  const insert = out.join('\n');
  // 한 줄이고 선택이 없으면 커서는 줄 끝, 아니면 바뀐 줄 전체를 선택
  const one = lines.length === 1 && s === e;
  return { from, to, insert, selStart: one ? from + insert.length : from, selEnd: from + insert.length };
}

export function formatEdit(text: string, selStart: number, selEnd: number, kind: FormatKind): Edit {
  const s = Math.min(selStart, selEnd);
  const e = Math.max(selStart, selEnd);
  if (kind === 'code' && text.slice(s, e).includes('\n')) {
    // 여러 줄은 코드 블록으로
    const sel = text.slice(s, e).replace(/\n$/, '');
    const before = s > 0 && text[s - 1] !== '\n' ? '\n' : '';
    const insert = `${before}\`\`\`\n${sel}\n\`\`\`\n`;
    return { from: s, to: e, insert, selStart: s + before.length + 4, selEnd: s + before.length + 4 + sel.length };
  }
  const w = WRAP[kind];
  if (w) return wrap(text, s, e, w[0], w[1], w[2]);
  if (kind === 'link') {
    const label = text.slice(s, e) || '링크 글';
    const insert = `[${label}](https://)`;
    const urlAt = s + label.length + 3;
    return { from: s, to: e, insert, selStart: urlAt, selEnd: urlAt + 'https://'.length };
  }
  return prefixLines(text, s, e, kind);
}

/** 편집을 글에 적용한 결과 (테스트 · 실행 취소가 안 되는 환경의 대체용) */
export function applyEdit(text: string, edit: Edit): string {
  return text.slice(0, edit.from) + edit.insert + text.slice(edit.to);
}
