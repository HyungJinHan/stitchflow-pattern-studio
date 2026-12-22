import { Gowun_Batang } from 'next/font/google';

/** 공방 사이트 제목 글꼴 — 부드러운 명조(고운바탕). 본문은 읽기 편한 고딕 그대로 */
/**
 * 낮 · 밤 — 화면이 그려지기 전에 방문한 사람의 기기 시계로 정한다 (저녁 7시 ~ 아침 7시는 밤).
 * 해 · 달 버튼으로 고른 게 있으면 그 방문 동안은 그걸 따른다. 그려지기 전에 정해서 밝게 떴다가 어두워지는 깜빡임이 없다.
 */
const modeScript = `try{var m=sessionStorage.getItem('monic:shop-mode');if(m!=='day'&&m!=='night'){var h=new Date().getHours();m=h>=19||h<7?'night':'day'}document.documentElement.dataset.shop=m}catch(e){document.documentElement.dataset.shop='day'}`;

const title = Gowun_Batang({ weight: ['400', '700'], display: 'swap', variable: '--font-title', preload: false });

/** 공방 화면 틀 — 낮 · 밤 정하기와 제목 글꼴. 공방 layout 과, 공방 주소의 없는 주소 화면(앱 맨 위 not-found)이 함께 쓴다 */
export function ShopFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: modeScript }} />
      <div className={title.variable} style={{ display: 'contents' }}>
        {children}
      </div>
    </>
  );
}
