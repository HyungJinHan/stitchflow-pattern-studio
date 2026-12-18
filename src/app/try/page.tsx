import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Studio } from '@/components/studio/Studio';
import { DEMO_PROJECT } from '@/lib/demo/bear';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('try') };
}

/** 체험: 로그인 없이 예시 «곰돌이 인형» 을 고쳐 본다 (저장 안 됨 · 로그인하면 proxy 가 작품 목록으로 보낸다) */
export default function TryPage() {
  return <Studio projectId={DEMO_PROJECT.id} trial />;
}
