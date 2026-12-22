import { SHOP } from '@/lib/site';
import { ShopFrame } from './ShopFrame';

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
      <ShopFrame>{children}</ShopFrame>
    </>
  );
}
