import { describe, expect, it } from 'vitest';
import { APP_FOOTER, hasNewReply, isInquiryFilter, matchesFilter, newReplyCount, inquiryStatus, splitAppMark, splitAttachments, splitAuthor } from './issues';

const issueBody = `시작을 원형뜨기 따로 매직링 따로

<details><summary>현재 도안</summary>

\`\`\`
[양뜨기] 머리 (원형)
시작: 매직링
\`\`\`
</details>

---
_뜨개노트 앱에서 등록됨_`;

describe('앱 문의 규칙', () => {
  it('앱 표시가 있으면 앱 사용자 글, 표시는 떼어 낸다', () => {
    expect(splitAppMark(`네 맞아요${APP_FOOTER}`)).toEqual({ text: '네 맞아요', fromApp: true });
    expect(splitAppMark('문의 감사합니다!\r\n이렇게 나누려고 해요.')).toEqual({ text: '문의 감사합니다!\n이렇게 나누려고 해요.', fromApp: false });
    expect(splitAppMark(null)).toEqual({ text: '', fromApp: false });
    // 본문 중간의 구분선은 표시가 아니다
    expect(splitAppMark('위\n---\n아래').fromApp).toBe(false);
  });

  it('«현재 도안» 첨부를 따로 꺼낸다', () => {
    const { text, fromApp } = splitAppMark(issueBody);
    expect(fromApp).toBe(true);
    expect(splitAttachments(text)).toEqual({
      text: '시작을 원형뜨기 따로 매직링 따로',
      attachments: [{ summary: '현재 도안', code: '[양뜨기] 머리 (원형)\n시작: 매직링' }],
    });
  });

  it('상태: 닫힘 = 해결됨, 마지막 글이 개발자면 답변 있음', () => {
    expect(inquiryStatus('closed', { fromApp: true })).toBe('closed');
    expect(inquiryStatus('open', null)).toBe('waiting');
    expect(inquiryStatus('open', { fromApp: false })).toBe('answered');
    expect(inquiryStatus('open', { fromApp: true })).toBe('waiting');
  });

  it('마지막으로 본 뒤 새 개발자 답변이 있으면 점', () => {
    expect(hasNewReply({ lastReplyAt: null }, undefined)).toBe(false);
    expect(hasNewReply({ lastReplyAt: '2026-12-15T01:00:00Z' }, undefined)).toBe(true);
    expect(hasNewReply({ lastReplyAt: '2026-12-15T01:00:00Z' }, '2026-12-15T01:00:00Z')).toBe(false);
    expect(hasNewReply({ lastReplyAt: '2026-12-15T02:00:00Z' }, '2026-12-15T01:00:00Z')).toBe(true);
  });
});

describe('newReplyCount — 도움말 메뉴 새 답변 수', () => {
  const issues = [
    { number: 1, lastReplyAt: '2026-12-15T01:00:00Z' },
    { number: 2, lastReplyAt: '2026-12-15T02:00:00Z' },
    { number: 3, lastReplyAt: null },
  ];
  it('본 적 없는 답변이 있는 문의만 센다', () => {
    expect(newReplyCount(issues, {})).toBe(2);
  });
  it('본 시각 뒤에 온 답변만 센다', () => {
    expect(newReplyCount(issues, { 1: '2026-12-15T01:00:00Z', 2: '2026-12-15T01:30:00Z' })).toBe(1);
    expect(newReplyCount(issues, { 1: '2026-12-15T01:00:00Z', 2: '2026-12-15T02:00:00Z' })).toBe(0);
  });
});

describe('splitAuthor — 봇 글 · 예전 앱 표시 글을 앱 사용자 글로', () => {
  const bot = 'stitchflow-note[bot]';
  it('봇이 쓴 글은 앱 글', () => {
    expect(splitAuthor({ body: '부호 하나 더', login: bot }, bot)).toEqual({ text: '부호 하나 더', fromApp: true });
  });
  it('형진님이 GitHub 에서 쓴 글은 개발자 답변', () => {
    expect(splitAuthor({ body: '감사해요', login: 'HyungJinHan' }, bot).fromApp).toBe(false);
  });
  it('봇 전에 토큰으로 올린 글은 앱 표시로 앱 글', () => {
    expect(splitAuthor({ body: `예전 글${APP_FOOTER}`, login: 'HyungJinHan' }, bot)).toEqual({ text: '예전 글', fromApp: true });
  });
  it('봇을 안 쓰면 앱 표시로만 가린다', () => {
    expect(splitAuthor({ body: '글', login: 'HyungJinHan' }, null).fromApp).toBe(false);
  });
});

describe('문의 목록 거르기', () => {
  const list = [{ status: 'waiting' as const }, { status: 'answered' as const }, { status: 'closed' as const }];
  it('진행 중 = 답변 대기 · 답변 있음, 해결됨 = 닫힌 문의, 전체 = 모두', () => {
    expect(list.filter((i) => matchesFilter(i, 'active')).map((i) => i.status)).toEqual(['waiting', 'answered']);
    expect(list.filter((i) => matchesFilter(i, 'closed')).map((i) => i.status)).toEqual(['closed']);
    expect(list.filter((i) => matchesFilter(i, 'all'))).toHaveLength(3);
  });
  it('저장된 값이 이상하면 거르기 값으로 보지 않는다', () => {
    expect(isInquiryFilter('closed')).toBe(true);
    expect(isInquiryFilter('done')).toBe(false);
    expect(isInquiryFilter(null)).toBe(false);
  });
});
