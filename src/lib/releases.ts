/**
 * 릴리스 노트 — 이 파일 하나가 원본이다.
 * 앱 안 «새 소식» 창과 GitHub 릴리스 본문(`npm run release:notes -- <버전>`)이 모두 여기서 만들어진다.
 * 새 버전은 배열 맨 앞에 넣는다 (최신이 위).
 */

export interface ReleaseItem {
  /** 굵게 보일 앞머리 (없으면 본문만) */
  title?: string;
  text: string;
}

export type SectionKind = 'new' | 'ui' | 'fix';

export interface ReleaseSection {
  kind: SectionKind;
  items: ReleaseItem[];
}

export interface Release {
  version: string;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  intro?: string;
  sections: ReleaseSection[];
}

/** 앱 «새 소식» 창에 담는 최대 버전 수 — 그보다 오래된 소식은 GitHub 릴리스에서 본다 */
export const MAX_IN_APP = 10;

/** 전체 릴리스 목록 (GitHub) */
export const RELEASES_URL = 'https://github.com/HyungJinHan/stitchflow-pattern-studio/releases';

export const SECTION_TITLE: Record<SectionKind, string> = {
  new: '✨ 할 수 있는 것',
  ui: '🎨 화면 정리',
  fix: '🐛 고친 것',
};

export const RELEASES: Release[] = [
  {
    version: '1.3.1',
    date: '2026-12-15',
    title: '뜨기 기호 4개 추가',
    sections: [
      {
        kind: 'new',
        items: [
          {
            title: '새 기호',
            text: '긴뜨기 4코 구슬뜨기, 한길긴뜨기 4코 구슬뜨기, 한길긴뜨기 4코 팝콘뜨기, 짧은뜨기 3코 모아뜨기를 쓸 수 있어요.',
          },
        ],
      },
      {
        kind: 'fix',
        items: [
          {
            title: '늘려뜨기 뜻',
            text: '«N코 늘려뜨기», «N코 넣어뜨기»를 한 코에 N코 뜨는 것으로 읽어요. «짧은뜨기 2코 늘려뜨기»는 늘리기(한 코에 2코), «짧은뜨기 3코 늘려뜨기»는 한 코에 3코예요. 전에 한 코에 3코로 쓰셨다면 «3코 늘려뜨기»로 고쳐 주세요.',
          },
          { text: '«짧은뜨기 3코 늘려뜨기 2번» 처럼 적으면 읽지 못하던 문제를 고쳤어요.' },
        ],
      },
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-15',
    title: '앱에서 문의 답변 보기',
    intro: '이제 문의에 달린 답변을 앱 안에서 바로 읽고, GitHub 계정 없이 답글도 달 수 있어요.',
    sections: [
      {
        kind: 'new',
        items: [
          {
            title: '문의 답변 읽기',
            text: '문의 목록에서 문의를 누르면 앱 안에서 대화처럼 열려요. 내가 쓴 글은 오른쪽, 개발자 답변은 왼쪽에 보여요.',
          },
          {
            title: '답글 달기',
            text: '답변 아래 입력칸에서 바로 답글을 보낼 수 있어요(Ctrl/⌘ + Enter). GitHub 계정이 없어도 돼요.',
          },
          {
            title: '문의 상태 표시',
            text: '문의마다 «답변 대기», «답변 있음», «해결됨»이 붙고, 새 답변이 오면 빨간 점으로 알려 줘요.',
          },
        ],
      },
      {
        kind: 'ui',
        items: [
          {
            title: '문의 창 정리',
            text: '«문의 목록»과 «새 문의 쓰기»를 탭으로 나눴어요. 문의를 등록하면 창이 닫히지 않고 방금 쓴 문의가 열려요.',
          },
          {
            title: '글 모양',
            text: '문의와 답변의 목록, 굵은 글씨, 표, 링크 같은 꾸밈이 기호 그대로가 아니라 제 모양으로 보여요.',
          },
        ],
      },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-14',
    title: '뜨기 기호 대폭 추가',
    intro: '자주 쓰는 뜨기 기호 17가지를 더했어요. 구슬·팝콘·걸어뜨기·무늬 뜨기까지 도안에 적고 그릴 수 있어요.',
    sections: [
      {
        kind: 'new',
        items: [
          { title: '늘리기·줄이기 기호 추가', text: '한길 3코 늘리기, 한길 3코 모아뜨기를 쓸 수 있어요.' },
          {
            title: '구슬·팝콘뜨기',
            text: '긴뜨기 3코 구슬, 한길 3코·5코 구슬, 긴뜨기 4코·5코 팝콘, 한길 5코 팝콘을 쓸 수 있어요.',
          },
          {
            title: '걸어뜨기·되돌아뜨기',
            text: '앞걸어 한길, 뒤걸어 한길, 되돌아짧은뜨기를 쓸 수 있어요. «이랑뜨기»라고 적으면 뒷고리 짧은뜨기로 읽어요.',
          },
          {
            title: '무늬·장식 뜨기',
            text: '피코, 빼뜨기 피코, X자뜨기, 조개뜨기(한 코에 한길 5코), 솔잎뜨기(한 코에 한길 7코)를 쓸 수 있어요.',
          },
          {
            title: '건너뛰기',
            text: '아래 단의 코를 뜨지 않고 넘어가는 «건너뛰기»를 적을 수 있어요. 콧수에는 들어가지 않아요.',
          },
          {
            title: '사용 설명서',
            text: '새 뜨기마다 적는 법과 예시를 넣었어요. 설명이 실제 뜨는 법과 다르면 앱의 «문의»로 알려 주세요.',
          },
        ],
      },
      {
        kind: 'ui',
        items: [
          {
            title: '기호 팔레트 분류',
            text: '기호를 기본, 늘리기·줄이기, 구슬·팝콘, 걸어뜨기, 무늬·장식으로 묶었어요. 분류 제목을 누르면 접고 펼칠 수 있고, 지금 도안에서 쓴 기호는 맨 위 «이 도안»에 모여요.',
          },
          {
            title: '휴대폰 기호 팔레트',
            text: '휴대폰에서는 위쪽 분류 탭을 고르면 아래 한 줄에 그 분류의 기호가 나와요. 분류와 기호가 헷갈리지 않아요.',
          },
          { title: '스크롤바', text: '화면 곳곳의 스크롤바를 얇고 둥글게 바꿨어요.' },
        ],
      },
    ],
  },
  {
    version: '1.1.2',
    date: '2026-12-14',
    title: '새 소식 정리',
    sections: [
      {
        kind: 'ui',
        items: [
          { text: '«새 소식»은 최신 버전만 펼쳐 두고, 이전 버전은 제목만 보여요. 누르면 펼쳐져요.' },
          { text: '앱에서는 최근 10개 버전까지 보여 주고, 전체 업데이트 내역은 맨 아래 GitHub 릴리스 링크에서 볼 수 있어요.' },
        ],
      },
    ],
  },
  {
    version: '1.1.1',
    date: '2026-12-14',
    title: '새 소식 창 넓히기',
    sections: [
      {
        kind: 'ui',
        items: [{ text: '«새 소식» 창을 넓혀서 가로로 좁고 세로로 길던 모습을 고쳤어요. 휴대폰에서는 예전처럼 화면 너비에 맞춰요.' }],
      },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-14',
    title: '다리 잇기',
    intro: '인형 몸통처럼 두 다리를 이어 올라가는 도안도 적고 그릴 수 있어요.',
    sections: [
      {
        kind: 'new',
        items: [
          {
            title: '두 다리를 이어 몸통 시작',
            text: '«시작: 다리 잇기 (다리, 사슬 3)»처럼 적으면 같은 작품의 다리 두 개를 사슬로 이어 몸통 1단을 떠요. 두 다리 모양이 다르면 «왼다리 + 오른다리»처럼 적으면 돼요.',
          },
          {
            title: '몸통 1단 콧수 자동 확인',
            text: '다리 마지막 단 콧수와 사이 사슬 양쪽을 더해 1단 콧수를 맞춰 봐요. 다리를 고치면 몸통 기준도 같이 바뀌어요.',
          },
          { title: '사슬 수 제안', text: '1단 콧수가 맞지 않으면 사이 사슬을 몇 코로 바꾸면 맞는지 알려 줘요.' },
          {
            title: '다리 잇기 도안',
            text: '두 다리를 ①·② 점선 원으로, 그 사이 사슬과 몸통 1단을 함께 그려요. 1단을 어디서 시작해 어느 방향으로 도는지도 보여요.',
          },
          { title: '다리 파트 안내', text: '다리 파트에 «두 번째 다리는 실을 끊지 않고 몸통으로 이어 간다»는 안내가 떠요.' },
        ],
      },
      {
        kind: 'ui',
        items: [
          { text: '편집기에 «+ 시작: 다리 잇기» 버튼을 추가하고, 작성법에 «다리 잇기 (인형 몸통)» 설명과 경고 풀이를 넣었어요.' },
          { text: '로그인 화면과 작품 목록 아래에 저작권 표시가 생겼어요.' },
        ],
      },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-14',
    title: '뜨개노트 첫 정식 버전',
    intro: '서술형 도안을 글로 적으면 기호 도안으로 그려 주고, 콧수가 맞는지 확인해 주는 내 도안 노트예요.',
    sections: [
      {
        kind: 'new',
        items: [
          {
            title: '글로 쓰면 도안으로',
            text: '«1단: 짧은뜨기 6코 (6코)»처럼 적으면 원형 · 타원 · 사각 모티브 · 평면 도안을 그리고, 단마다 콧수를 맞춰 봐요.',
          },
          {
            title: '도안 위에서 바로 고치기',
            text: '기호를 끌어다 코 위에 놓으면 바뀌고, 코 사이에 놓으면 끼워 넣어지고, 바깥 점선에 놓으면 새 단이 돼요. 클릭하면 기호가 바뀌고 우클릭하면 지워져요.',
          },
          {
            title: '처음이어도 쉽게',
            text: '서술형 도안 작성법과 빠른 시작 프리셋(매직링 원형 · 인형 머리 · 파우치 바닥 · 사각 모티브 · 평면)이 있어요.',
          },
          { title: '작품 · 파츠 관리', text: '작품 하나에 여러 파츠(머리 ×1, 팔 ×2…)를 두고, 완성 사진을 올릴 수 있어요.' },
          { title: '전체 작품 화면', text: '작품 검색 · 정렬 · 통계를 볼 수 있어요.' },
          {
            title: '내려받기 · 인쇄',
            text: '이미지(PNG), PDF(A4 한 장), SVG로 받거나 인쇄할 수 있고, 로고 워터마크가 들어가요.',
          },
          {
            title: '안전한 저장',
            text: '저장 버튼과 되돌리기가 있고, 저장 안 하고 나가려 하면 알려 줘요. 인터넷이 끊기면 알려 주고, 다시 연결되면 저장해요.',
          },
          { title: '단축키', text: '저장 Ctrl+S, 되돌리기 Ctrl+Alt+Z, 단축키 목록 ?. 맥에서는 ⌘ · ⌥로 보여요.' },
          { text: '다크 모드와 휴대폰 화면을 지원해요.' },
          { text: '아이디로 로그인하고 비밀번호를 바꿀 수 있어요.' },
          { text: '도움말에서 문의 · 버그를 바로 알릴 수 있어요.' },
        ],
      },
      {
        kind: 'ui',
        items: [
          { text: '위쪽 버튼을 «내려받기 ▾ · 도움말 · 내 계정» 메뉴로 묶어 깔끔해졌어요.' },
          { text: '버튼에 마우스를 올리면 설명 말풍선이 떠요.' },
          { text: '저장 성공 알림은 초록, 실패는 빨강으로 보여요.' },
        ],
      },
      {
        kind: 'fix',
        items: [
          { text: '파츠만 바꿔 봐도 «저장 안 됨»이 뜨던 문제' },
          { text: '사각 모티브 모서리 사슬이 꼭짓점에 오지 않던 문제' },
          { text: '빼뜨기 위치와 단 이음선 주변 빈 공간' },
          { text: '문의 창의 최근 이슈가 옛 내용으로 보이던 문제' },
          { text: '같은 단 번호를 두 번 쓰면 생기던 오류' },
        ],
      },
    ],
  },
];

export const LATEST_RELEASE: Release = RELEASES[0];

/** GitHub 릴리스 본문 (마크다운) */
export function releaseMarkdown(r: Release): string {
  const out: string[] = [`## v${r.version} — ${r.title}`, ''];
  if (r.intro) out.push(r.intro, '');
  for (const s of r.sections) {
    out.push(`### ${SECTION_TITLE[s.kind]}`, '');
    for (const it of s.items) out.push(it.title ? `- **${it.title}:** ${it.text}` : `- ${it.text}`);
    out.push('');
  }
  return out.join('\n').trimEnd() + '\n';
}

export function findRelease(version: string): Release | undefined {
  return RELEASES.find((r) => r.version === version.replace(/^v/, ''));
}
