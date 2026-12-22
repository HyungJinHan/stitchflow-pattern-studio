import { Gowun_Batang } from 'next/font/google';
import { SHOP } from '@/lib/site';

/** 공방 사이트 제목 글꼴 — 부드러운 명조(고운바탕). 본문은 읽기 편한 고딕 그대로 */
/**
 * 낮 · 밤 — 화면이 그려지기 전에 방문한 사람의 기기 시계로 정한다 (저녁 7시 ~ 아침 7시는 밤).
 * 해 · 달 버튼으로 고른 게 있으면 그 방문 동안은 그걸 따른다. 그려지기 전에 정해서 밝게 떴다가 어두워지는 깜빡임이 없다.
 */
const modeScript = `try{var m=sessionStorage.getItem('monic:shop-mode');if(m!=='day'&&m!=='night'){var h=new Date().getHours();m=h>=19||h<7?'night':'day'}document.documentElement.dataset.shop=m}catch(e){document.documentElement.dataset.shop='day'}`;

const title = Gowun_Batang({ weight: ['400', '700'], display: 'swap', variable: '--font-title', preload: false });

/**
 * 구글 · 네이버 소유 확인 태그.
 * metadata 로 두면 Next 가 일반 방문자에게는 본문 뒤로 흘려 보내서(스트리밍 metadata), 확인 로봇이 Next 가 아는
 * 이름이 아니면 태그가 <head> 밖에 놓여 소유 확인이 실패한다. 그래서 <meta> 를 직접 그린다 — React 가 늘 <head> 로 올린다.
 */
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  const { google, naver } = SHOP.verification;
  return (
    <>
      {google && <meta name="google-site-verification" content={google} />}
      {naver && <meta name="naver-site-verification" content={naver} />}
      <script dangerouslySetInnerHTML={{ __html: modeScript }} />
      <div className={title.variable} style={{ display: 'contents' }}>
        {children}
      </div>
    </>
  );
}
