import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export function jsonError(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

/** route handler 공통 에러 처리 */
export function handle<T extends unknown[]>(fn: (...args: T) => Promise<Response>) {
  return async (...args: T): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof ZodError) return jsonError(400, e.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', '));
      console.error(e);
      const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : '서버 오류';
      return jsonError(500, msg);
    }
  };
}
