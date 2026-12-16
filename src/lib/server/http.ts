import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { apiTranslator, type ApiMessageKey } from '@/i18n/api';
import { LOCALE_COOKIE } from '@/i18n/config';

/** 인증 실패 (401: 로그인 필요 · 403: 비밀번호 변경 필요) */
export class AuthError extends Error {
  constructor(
    public status: 401 | 403,
    public key: ApiMessageKey,
  ) {
    super(key);
  }
}

export function jsonError(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

/** 고른 언어의 API 문구 */
export async function apiT() {
  return apiTranslator((await cookies()).get(LOCALE_COOKIE)?.value);
}

/** 문구 키로 오류 응답 (messages 의 api.*) */
export async function apiError(status: number, key: ApiMessageKey, values?: Record<string, string | number>) {
  return jsonError(status, (await apiT())(key, values));
}

/** route handler 공통 에러 처리 */
export function handle<T extends unknown[]>(fn: (...args: T) => Promise<Response>) {
  return async (...args: T): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof AuthError) return apiError(e.status, e.key);
      if (e instanceof ZodError) return jsonError(400, e.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', '));
      console.error(e);
      const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : (await apiT())('server');
      return jsonError(500, msg);
    }
  };
}
