// 비밀번호 규칙 — 브라우저(변경 화면)와 서버가 함께 쓴다. node:crypto 를 들이지 않는다.

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

/** 새 비밀번호 규칙. 통과하면 null, 아니면 사용자에게 보일 이유 */
export function checkNewPassword(next: string, ctx: { username: string; current: string }): string | null {
  if (next.length < PASSWORD_MIN) return `새 비밀번호는 ${PASSWORD_MIN}자 이상이어야 합니다.`;
  if (next.length > PASSWORD_MAX) return `새 비밀번호는 ${PASSWORD_MAX}자 이하여야 합니다.`;
  if (next === ctx.current) return '지금 비밀번호와 다른 비밀번호를 정해 주세요.';
  if (next.toLowerCase().includes(ctx.username.toLowerCase())) return '아이디가 들어간 비밀번호는 쓸 수 없습니다.';
  if (new Set(next).size === 1) return '같은 글자만 반복한 비밀번호는 쓸 수 없습니다.';
  return null;
}
