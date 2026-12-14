import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';

/** 작품을 못 불러왔을 때: 없는 작품(404) · 그 밖의 오류(500) */
export function StudioError({ notFound, error, onRetry }: { notFound: boolean; error: string; onRetry: () => void }) {
  if (notFound) {
    return (
      <ErrorScreen
        code="404"
        art="dropped"
        title="이 작품을 찾을 수 없어요"
        message={<p>지워졌거나 주소가 잘못된 작품이에요. 전체 작품에서 다시 골라 주세요.</p>}
      >
        <Button asChild>
<Link href="/">
          ← 전체 작품으로
        </Link>
</Button>
      </ErrorScreen>
    );
  }
  return (
    <ErrorScreen
      code="500"
      art="tangled"
      title="작품을 불러오지 못했어요"
      message={
        <>
          <p>잠시 뒤 다시 떠 보세요. 저장된 도안은 그대로 있어요.</p>
          <p>{error}</p>
        </>
      }
    >
      <Button type="button" onClick={onRetry}>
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
