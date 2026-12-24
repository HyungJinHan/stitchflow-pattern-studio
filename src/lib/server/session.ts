// 세션 쿠키 서명/검증 (Web Crypto — proxy 와 route handler 양쪽에서 사용)
//
// 쿠키 값: <종류>.<userId>.<passwordVersion>.<mustChange 0|1>.<exp>.<HMAC>
//  - 종류 = v2(뜨개노트) · shop1(공방 관리). 서로 바꿔 쓸 수 없다 — 두 사이트의 로그인은 따로다.
//  - passwordVersion = 비밀번호를 바꾼 시각(ms). 비밀번호를 바꾸면 이전 세션은 API 에서 거부된다.
//  - proxy 는 서명·만료·mustChange 만 본다(DB 없이 빠르게). DB 대조는 API(requireUser)가 한다.

export const SESSION_COOKIE = 'sf_session';
/** 공방 관리(monique.co.kr/admin) 로그인 쿠키 */
export const SHOP_ADMIN_COOKIE = 'monic_admin';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30일

export interface SessionClaims {
  uid: string;
  pwv: number;
  mustChange: boolean;
  exp: number;
}

export type SessionKind = 'v2' | 'shop1';

const enc = new TextEncoder();

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  let bin = '';
  for (const b of new Uint8Array(sig)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function signSession(secret: string, c: Omit<SessionClaims, 'exp'>, kind: SessionKind = 'v2'): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `${kind}.${c.uid}.${c.pwv}.${c.mustChange ? 1 : 0}.${exp}`;
  return `${payload}.${await hmac(secret, payload)}`;
}

export async function verifySession(secret: string, token: string | undefined, kind: SessionKind = 'v2'): Promise<SessionClaims | null> {
  if (!token) return null;
  const i = token.lastIndexOf('.');
  if (i < 0) return null;
  const payload = token.slice(0, i);
  const sig = token.slice(i + 1);
  const [ver, uid, pwv, mc, exp] = payload.split('.');
  if (ver !== kind || !uid || !(Number(exp) > Date.now() / 1000)) return null;
  if (!timingSafeEqual(await hmac(secret, payload), sig)) return null;
  return { uid, pwv: Number(pwv), mustChange: mc === '1', exp: Number(exp) };
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** 서명 키. 운영에서 SESSION_SECRET 이 없으면 로그인을 막는다 (빈 키로 서명하지 않도록). */
export function sessionSecret(): string | null {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  return process.env.NODE_ENV === 'production' ? null : 'dev-only-session-secret';
}

/** 로그인 없이 쓰는 모드 — 로컬 개발에서만. 운영에서는 무시한다. */
export function authDisabled(): boolean {
  return process.env.AUTH_DISABLED === 'true' && process.env.NODE_ENV !== 'production';
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return undefined;
}
