// 비밀번호 규칙 — 브라우저(변경 화면)와 서버가 함께 쓴다. node:crypto 를 들이지 않는다.

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

export type PasswordProblem = 'tooShort' | 'tooLong' | 'sameAsCurrent' | 'hasUsername' | 'repeated';

/** 새 비밀번호 규칙. 통과하면 null, 아니면 까닭 (문구는 messages 의 api.rule.<까닭>) */
export function checkNewPassword(next: string, ctx: { username: string; current: string }): PasswordProblem | null {
  if (next.length < PASSWORD_MIN) return 'tooShort';
  if (next.length > PASSWORD_MAX) return 'tooLong';
  if (next === ctx.current) return 'sameAsCurrent';
  if (next.toLowerCase().includes(ctx.username.toLowerCase())) return 'hasUsername';
  if (new Set(next).size === 1) return 'repeated';
  return null;
}
