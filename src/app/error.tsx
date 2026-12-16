'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useEffect } from 'react';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';

/** 500 — 화면을 그리다 생긴 오류 (루트 레이아웃 안) */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && 'digest' in error ? String((error as Error & { digest?: string }).digest ?? '') : '';

  return (
    <ErrorScreen
      code="500"
      art="tangled"
      title="실이 엉켰어요"
      message={
        <p>
          화면을 그리다가 문제가 생겼어요. 저장된 도안은 그대로 있어요.
          <br />
          다시 떠 보고, 계속 안 되면 도움말 → «문의 · 버그 알리기» 로 알려 주세요.
        </p>
      }
      reference={digest || undefined}
    >
      <Button type="button" onClick={() => retry()}>
        ↻ 다시 떠 보기
      </Button>
      <Button asChild variant="outline">
<Link href="/">
        ← 전체 작품으로
      </Link>
</Button>
    </ErrorScreen>
  );
}
