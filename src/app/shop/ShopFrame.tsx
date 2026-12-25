import { Gowun_Batang } from 'next/font/google';
import { shopModeScript } from '@/lib/shopMode';
import { ShopClock } from './ShopMode';

/** 공방 사이트 제목 글꼴 — 부드러운 명조(고운바탕). 본문은 읽기 편한 고딕 그대로 */
const title = Gowun_Batang({ weight: ['400', '700'], display: 'swap', variable: '--font-title', preload: false });

/** 공방 화면 틀 — 낮 · 밤 정하기와 제목 글꼴. 공방 layout 과, 공방 주소의 없는 주소 화면(앱 맨 위 not-found)이 함께 쓴다 */
export function ShopFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* 낮 · 밤은 그려지기 전에 정한다 — 밝게 떴다가 어두워지는 깜빡임이 없다 */}
      <script dangerouslySetInnerHTML={{ __html: shopModeScript }} />
      <ShopClock />
      <div className={title.variable} style={{ display: 'contents' }}>
        {children}
      </div>
    </>
  );
}
