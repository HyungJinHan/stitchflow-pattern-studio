// 앱 문의(GitHub 이슈) — 서버 · 브라우저가 같이 쓰는 타입과 규칙
//  - 앱 사용자는 GitHub 계정이 없으므로, 앱에서 쓴 글은 서버의 토큰으로 대신 올리고 끝에 표시를 붙인다.
//  - 표시가 있으면 «앱 사용자» 글, 없으면 GitHub 에서 직접 쓴 「개발자 답변」으로 본다 (12-15 형진님 목업)

export const APP_MARK = '뜨개노트 앱에서 등록됨';

/** 앱에서 올리는 글 끝에 붙는 표시 */
export const APP_FOOTER = `\n\n---\n_${APP_MARK}_`;

const FOOTER_RE = /\s*\n-{3,}\s*\n_뜨개노트 앱에서 등록됨[^\n]*_\s*$/;

/**
 * 앱 사용자 글인지 — 봇(GitHub App)이 쓴 글이거나, 봇 전에 개인 토큰으로 올린 글(끝에 앱 표시)이면 앱 글.
 * 앱 표시는 있으면 뗀다.
 */
export function splitAuthor(
  post: { body?: string | null; login?: string | null },
  botLogin: string | null,
): { text: string; fromApp: boolean } {
  const { text, fromApp } = splitAppMark(post.body);
  return { text, fromApp: fromApp || (!!botLogin && post.login === botLogin) };
}

/** 글 끝의 앱 표시를 떼고, 앱에서 쓴 글인지 알려 준다 */
export function splitAppMark(body: string | null | undefined): { text: string; fromApp: boolean } {
  const raw = (body ?? '').replace(/\r\n/g, '\n');
  const fromApp = FOOTER_RE.test(raw);
  return { text: (fromApp ? raw.replace(FOOTER_RE, '') : raw).trim(), fromApp };
}

export interface Attachment {
  summary: string;
  code: string;
}

const DETAILS_RE = /<details>\s*<summary>([\s\S]*?)<\/summary>\s*```[^\n]*\n([\s\S]*?)```\s*<\/details>/g;

/** 본문에서 「현재 도안」 같은 접힌 첨부(<details> + 코드 블록)를 따로 꺼낸다 */
export function splitAttachments(text: string): { text: string; attachments: Attachment[] } {
  const attachments: Attachment[] = [];
  const rest = text.replace(DETAILS_RE, (_m, summary: string, code: string) => {
    attachments.push({ summary: summary.trim(), code: code.replace(/\n$/, '') });
    return '';
  });
  return { text: rest.trim(), attachments };
}

/** 답변 대기 · 답변 있음(마지막 글이 개발자) · 해결됨(이슈 닫힘) */
export type InquiryStatus = 'waiting' | 'answered' | 'closed';

export function inquiryStatus(state: 'open' | 'closed', lastComment: { fromApp: boolean } | null): InquiryStatus {
  if (state === 'closed') return 'closed';
  if (!lastComment) return 'waiting';
  return lastComment.fromApp ? 'waiting' : 'answered';
}

export const STATUS_LABEL: Record<InquiryStatus, string> = {
  waiting: '답변 대기',
  answered: '답변 있음',
  closed: '해결됨',
};

export interface IssueSummary {
  number: number;
  title: string;
  state: 'open' | 'closed';
  url: string;
  createdAt: string;
  comments: number;
  labels: string[];
  status: InquiryStatus;
  /** 마지막 개발자 답변 시각 (새 답변 점 표시용) */
  lastReplyAt: string | null;
}

export interface ThreadPost {
  id: number;
  text: string;
  attachments: Attachment[];
  fromApp: boolean;
  createdAt: string;
}

export interface IssueThread {
  issue: IssueSummary;
  /** 처음 문의 (이슈 본문) */
  first: ThreadPost;
  comments: ThreadPost[];
}

/** 마지막으로 본 개발자 답변 시각보다 새 답변이 있나 */
export function hasNewReply(issue: Pick<IssueSummary, 'lastReplyAt'>, seenAt: string | undefined): boolean {
  if (!issue.lastReplyAt) return false;
  return !seenAt || seenAt < issue.lastReplyAt;
}

/** 새 답변이 온 문의 수 — 도움말 메뉴 «문의 · 버그 알리기» 배지 */
export function newReplyCount(issues: Pick<IssueSummary, 'number' | 'lastReplyAt'>[], seen: Record<string, string>): number {
  return issues.filter((i) => hasNewReply(i, seen[i.number])).length;
}

/** 문의 목록 거르기 — 진행 중(답변 대기 · 답변 있음) / 해결됨 / 전체 */
export type InquiryFilter = 'active' | 'closed' | 'all';

export const INQUIRY_FILTERS: { value: InquiryFilter; label: string; empty: string }[] = [
  { value: 'active', label: '진행 중', empty: '진행 중인 문의가 없어요.' },
  { value: 'closed', label: '해결됨', empty: '해결된 문의가 없어요.' },
  { value: 'all', label: '전체', empty: '아직 문의가 없어요. 「새 문의 쓰기」로 남겨 주세요.' },
];

export function matchesFilter(issue: Pick<IssueSummary, 'status'>, f: InquiryFilter): boolean {
  if (f === 'all') return true;
  return f === 'closed' ? issue.status === 'closed' : issue.status !== 'closed';
}

export function isInquiryFilter(v: unknown): v is InquiryFilter {
  return v === 'active' || v === 'closed' || v === 'all';
}
