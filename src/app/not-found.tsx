import { Button } from '@/components/ui/button';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';

export const metadata: Metadata = { title: '페이지를 찾을 수 없어요 — 뜨개노트' };

/** 404 — 없는 주소 */
export default function NotFound() {
  return (
    <ErrorScreen
      code="404"
      art="dropped"
      title="코를 하나 놓쳤어요"
      message={
        <p>
          찾는 페이지가 없어요. 주소가 바뀌었거나 지워진 작품일 수 있어요.
          <br />
          전체 작품에서 다시 찾아 주세요.
        </p>
      }
    >
      <Button asChild>
<Link href="/">
        ← 전체 작품으로
      </Link>
</Button>
    </ErrorScreen>
  );
}
