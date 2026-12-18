'use client';

import { Button } from '@/components/ui/button';
import { useEffect } from 'react';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';
import './globals.css';

/** 루트 레이아웃까지 무너졌을 때 — 자기 <html> 을 그리므로 테마도 여기서 직접 적용한다 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    try {
      const t = localStorage.getItem('stitchflow:theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : null);
      if (t) document.documentElement.dataset.theme = t;
    } catch {
      /* 저장소를 못 읽으면 기본 테마 */
    }
  }, [error]);

  const digest = error instanceof Error && 'digest' in error ? String((error as Error & { digest?: string }).digest ?? '') : '';

  return (
    <html lang="ko">
      <body>
        <title>문제가 생겼어요 | 뜨개노트</title>
        <ErrorScreen
          code="500"
          art="tangled"
          title="실이 엉켰어요"
          message={<p>앱을 여는 중에 문제가 생겼어요. 잠시 뒤 다시 떠 보세요.</p>}
          reference={digest || undefined}
        >
          <Button type="button" onClick={() => retry()}>
            ↻ 다시 떠 보기
          </Button>
          {/* 레이아웃이 무너진 상태라 클라이언트 이동 대신 새로 불러온다 */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <Button asChild variant="outline">
<a href="/">
            ← 전체 작품으로
          </a>
</Button>
        </ErrorScreen>
      </body>
    </html>
  );
}
