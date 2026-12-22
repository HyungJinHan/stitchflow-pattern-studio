/** 운영 주소 — 검색 노출(정식 주소 · 사이트맵)과 링크 미리 보기에 쓴다 */
export const SITE_URL = 'https://stitch.monique.co.kr';

/** 함께하는 공방 «모닉손뜨개» — 공방 사이트(monique.co.kr)와 카피라이트 링크 */
export const SHOP = {
  name: '모닉손뜨개',
  url: 'https://monique.co.kr',
  /** 이 주소로 들어오면 공방 사이트를 보인다 */
  hosts: ['monique.co.kr', 'www.monique.co.kr'],
  instagram: 'https://www.instagram.com/monique_1_hee/',
  /**
   * 검색엔진 소유 확인 값 — 구글 서치 콘솔 · 네이버 서치어드바이저에서 «HTML 태그» 방식으로 받은 content 값만 넣는다.
   * 비밀값이 아니다(페이지 머리에 그대로 보이는 값). 비어 있으면 태그를 넣지 않는다.
   */
  verification: { google: '9_X3RcDcQAkASF3nyL6Dw6HqTWFJiZmnYns4fJu4A1k', naver: '0228cadc41ad8bce357fb08848276bb062f7396e' },
};

/** 공방 사이트 주소(monique.co.kr · www)인가 — 검색 로봇에게 공방 사이트용 robots · 사이트맵을 준다 */
export const isShopHost = (host: string | null | undefined) => !!host && SHOP.hosts.includes(host.split(':')[0].toLowerCase());
