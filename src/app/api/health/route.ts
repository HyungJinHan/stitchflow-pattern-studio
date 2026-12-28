import { NextResponse } from 'next/server';
import { env } from '@/lib/server/env';
import { getRepository } from '@/lib/server/repository';

export const dynamic = 'force-dynamic';

/**
 * DB 상태 확인 + Supabase 무료 플랜 휴면(7일 미사용 시 일시정지) 방지용.
 * Vercel Cron 이 매일 호출한다 (vercel.json). CRON_SECRET 이 있으면 Bearer 로 검증.
 */
export async function GET(req: Request) {
  if (env.cronSecret && req.headers.get('authorization') !== `Bearer ${env.cronSecret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const repo = getRepository();
  try {
    await repo.ping();
    return NextResponse.json({ ok: true, storage: repo.kind, at: new Date().toISOString() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
