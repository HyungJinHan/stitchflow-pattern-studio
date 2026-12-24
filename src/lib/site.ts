/** 운영 주소 — 검색 노출(정식 주소 · 사이트맵)과 링크 미리 보기에 쓴다 */
export const SITE_URL = 'https://stitch.monique.co.kr';

/** 함께하는 공방 «모닉손뜨개» — 공방 사이트(monique.co.kr)와 카피라이트 링크 */
export const SHOP = {
  name: '모닉손뜨개',
  url: 'https://monique.co.kr',
  /** 이 주소로 들어오면 공방 사이트를 보인다 */
  hosts: ['monique.co.kr', 'www.monique.co.kr'],
  instagram: 'https://www.instagram.com/monique_1_hee/',
  /** 공방 자리 — 2026-07-01 광주 · 전남이 «전남광주통합특별시» 로 합쳐져 시·도 이름만 바뀌었다 (구 · 번지 · 우편번호는 그대로) */
  address: {
    region: '전남광주통합특별시',
    locality: '광산구',
    /** 도로명 주소 (크게) */
    street: '월계로 58-1, 103호 (월계동)',
    /** 지번 주소 (작게) */
    jibun: '월계동 781-6, 103호',
    /** 지도 앱 검색어 — 지도 앱이 새 시·도 이름을 아직 모를 수 있어 예전 이름으로 찾는다 */
    search: '광주 광산구 월계로 58-1',
  },
  /**
   * 검색엔진 소유 확인 값 — 구글 서치 콘솔 · 네이버 서치어드바이저에서 «HTML 태그» 방식으로 받은 content 값만 넣는다.
   * 비밀값이 아니다(페이지 머리에 그대로 보이는 값). 비어 있으면 태그를 넣지 않는다.
   */
  verification: { google: '9_X3RcDcQAkASF3nyL6Dw6HqTWFJiZmnYns4fJu4A1k', naver: '0228cadc41ad8bce357fb08848276bb062f7396e' },
};

/** 공방 사이트 주소(monique.co.kr · www)인가 — 검색 로봇에게 공방 사이트용 robots · 사이트맵을 준다 */
export const isShopHost = (host: string | null | undefined) => !!host && SHOP.hosts.includes(host.split(':')[0].toLowerCase());

/** 뜨개노트 운영 주소인가 (로컬 · 미리 보기 주소는 아니다) */
export const isAppHost = (host: string | null | undefined) => host?.split(':')[0].toLowerCase() === new URL(SITE_URL).host;
