import { createSign } from 'node:crypto';

// GitHub App 인증용 JWT (RS256) — 패키지 없이 node:crypto 로 만든다.
// GitHub 규칙: iat 는 시계 차이를 감안해 60초 전, exp 는 최대 10분 뒤. iss = App ID.

const b64url = (s: string | Buffer) => Buffer.from(s).toString('base64url');

/** Vercel 환경변수에 줄바꿈이 \n 글자로 들어온 경우도 받아 준다 */
export function normalizePem(pem: string): string {
  return pem.includes('\\n') ? pem.replace(/\\n/g, '\n') : pem;
}

export function appJwt(appId: string, privateKeyPem: string, nowSec = Math.floor(Date.now() / 1000)): string {
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({ iat: nowSec - 60, exp: nowSec + 9 * 60, iss: appId }));
  const data = `${header}.${payload}`;
  const sig = createSign('RSA-SHA256').update(data).sign(normalizePem(privateKeyPem));
  return `${data}.${b64url(sig)}`;
}
