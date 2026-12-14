import { StitchLoader } from '@/components/feedback/StitchLoader';

/** 화면 이동 중 (서버에서 다음 화면을 준비하는 동안) */
export default function Loading() {
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
      <StitchLoader size={110} label="불러오는 중…" />
    </div>
  );
}
