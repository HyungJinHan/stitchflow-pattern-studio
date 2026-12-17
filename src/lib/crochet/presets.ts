import type { FlatDir, JoinMode, Part, ProjectData, Shape } from './types';

export interface Preset {
  label: string;
  shape: Shape;
  join: JoinMode;
  /** 평면일 때 뜨는 방향 (없으면 왕복) */
  flatDir?: FlatDir;
  text: string;
}

/** «다리 잇기» 시작 줄 (시작 칩 · 줄 넣기 · 인형 바탕이 같이 쓴다) */
export const JOIN_START_LINE = '시작: 다리 잇기 (다리, 사슬 3)';

export const PRESETS: Record<string, Preset> = {
  circle: {
    label: '원형 (빼뜨기 마무리)',
    shape: 'circle',
    join: 'joined',
    text: [
      '시작: 원형뜨기',
      '1단: 짧은뜨기 6코 (6코)',
      '2단: 늘리기 6번 (12코)',
      '3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)',
      '4단: (짧은뜨기 2, 늘리기 1) x 6 (24코)',
    ].join('\n'),
  },
  amigurumi: {
    label: '인형 머리 (매직링 나선)',
    shape: 'circle',
    join: 'spiral',
    text: [
      '시작: 매직링',
      '1단: 짧은뜨기 6코 (6코)',
      '2단: 늘리기 6번 (12코)',
      '3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)',
      '4단: (짧은뜨기 2, 늘리기 1) x 6 (24코)',
      '5~6단: 짧은뜨기 24코 (24코)',
      '7단: (짧은뜨기 2, 줄이기 1) x 6 (18코)',
    ].join('\n'),
  },
  ball: {
    label: '공 (매직링 나선)',
    shape: 'circle',
    join: 'spiral',
    text: [
      '시작: 매직링',
      '1단: 짧은뜨기 6코 (6코)',
      '2단: 늘리기 6번 (12코)',
      '3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)',
      '4~6단: 짧은뜨기 18코 (18코)',
      '7단: (짧은뜨기 1, 줄이기 1) x 6 (12코)',
      '8단: 줄이기 6번 (6코)',
    ].join('\n'),
  },
  tube: {
    label: '원통 (바닥 + 옆면)',
    shape: 'circle',
    join: 'joined',
    text: [
      '시작: 원형뜨기',
      '1단: 짧은뜨기 6코 (6코)',
      '2단: 늘리기 6번 (12코)',
      '3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)',
      '4단: 뒷이랑 짧은뜨기 18코 (18코)',
      '5~10단: 짧은뜨기 18코 (18코)',
    ].join('\n'),
  },
  oval: {
    label: '타원 (파우치 바닥)',
    shape: 'oval',
    join: 'joined',
    text: [
      '시작: 사슬 8코',
      '1단: 짧은뜨기 6코, 3코 늘리기 1, 짧은뜨기 5코, 늘리기 1 (16코)',
      '2단: 늘리기 1, 짧은뜨기 5코, 늘리기 3번, 짧은뜨기 5코, 늘리기 2번 (22코)',
    ].join('\n'),
  },
  ridge: {
    label: '이랑뜨기',
    shape: 'flat',
    join: 'joined',
    // 단마다 뒷이랑만 주워 골을 낸다 (목도리 · 테두리)
    text: ['시작: 사슬 10코', '1단: 짧은뜨기 10코 (10코)', '2~10단: 뒷이랑 짧은뜨기 10코 (10코)'].join('\n'),
  },
  shell: {
    label: '조개무늬',
    shape: 'flat',
    join: 'joined',
    // 한 묶음 6자리 (건너뛰기 2 · 조개뜨기 · 건너뛰기 2 · 짧은뜨기) + 양끝 짧은뜨기 1
    text: [
      '시작: 사슬 19코',
      '1단: 짧은뜨기 19코 (19코)',
      '2단: 짧은뜨기 1, (건너뛰기 2, 조개뜨기 1, 건너뛰기 2, 짧은뜨기 1) x 3 (19코)',
      '3단: 짧은뜨기 19코 (19코)',
    ].join('\n'),
  },
  popcorn: {
    label: '팝콘무늬',
    shape: 'flat',
    join: 'joined',
    text: [
      '시작: 사슬 13코',
      '1단: 짧은뜨기 13코 (13코)',
      '2단: 짧은뜨기 1, (한길긴뜨기 5코 팝콘뜨기 1, 짧은뜨기 1) x 6 (13코)',
      '3단: 짧은뜨기 13코 (13코)',
    ].join('\n'),
  },
  bobble: {
    label: '구슬무늬',
    shape: 'flat',
    join: 'joined',
    text: [
      '시작: 사슬 13코',
      '1단: 짧은뜨기 13코 (13코)',
      '2단: 짧은뜨기 1, (한길긴뜨기 3코 구슬뜨기 1, 짧은뜨기 1) x 6 (13코)',
      '3단: 짧은뜨기 13코 (13코)',
    ].join('\n'),
  },
  ovalBag: {
    label: '타원 가방 (바닥 + 옆면)',
    shape: 'oval',
    join: 'joined',
    // 바닥 끝에서 앞걸어뜨기 한 단으로 꺾어 옆면을 올린다 (문의 #75)
    text: [
      '시작: 사슬 8코',
      '1단: 짧은뜨기 6코, 3코 늘리기 1, 짧은뜨기 5코, 늘리기 1 (16코)',
      '2단: 늘리기 1, 짧은뜨기 5코, 늘리기 3번, 짧은뜨기 5코, 늘리기 2번 (22코)',
      '3단: 앞걸어뜨기 22코 (22코)',
      '4~10단: 짧은뜨기 22코 (22코)',
    ].join('\n'),
  },
  square: {
    label: '사각 모티브',
    shape: 'square',
    join: 'joined',
    text: [
      '시작: 매직링',
      '1단: (한길긴뜨기 3, 사슬 2) x 4 (12코)',
      '2단: (한길긴뜨기 1, 한길긴뜨기 늘리기 1, 한길긴뜨기 1, 사슬 2) x 4 (16코)',
    ].join('\n'),
  },
  flat: {
    label: '평면 왕복뜨기',
    shape: 'flat',
    join: 'joined',
    text: ['시작: 사슬 10코', '1~3단: 짧은뜨기 10코 (10코)', '4단: 한길긴뜨기 10코 (10코)'].join('\n'),
  },
  flatOneway: {
    label: '평면 편도뜨기',
    shape: 'flat',
    join: 'joined',
    flatDir: 'oneway',
    // 시작 · 끝 단과 반복 구간만 — 범위 줄은 도식에서 한 단으로 접힌다 (문의 #127)
    text: ['시작: 사슬 10코', '1단: 짧은뜨기 10코 (10코)', '2~20단: 한길긴뜨기 10코 (10코)', '21단: 짧은뜨기 10코 (10코)'].join('\n'),
  },
  flatRound: {
    label: '둘레뜨기 옆면 (펼친 그림)',
    shape: 'flat',
    join: 'joined',
    flatDir: 'round',
    // 빙 둘러 뜬 옆면을 펼쳐 그린다. 기둥 · 첫 시작 · 끝나는 자리가 «오른쪽에서 N코째» 에 선다 (문의 #127)
    // 한 바퀴 40코: 24코를 넘어 처음부터 «가운데 생략» 으로 보인다
    text: [
      '시작: 사슬 40코 원형코, 오른쪽에서 27코째부터',
      '1단: 짧은뜨기 40코 (40코)',
      '2~12단: 한길긴뜨기 40코 (40코)',
      '13단: 짧은뜨기 40코 (40코)',
    ].join('\n'),
  },
  rib: {
    label: '걸어뜨기 고무단',
    shape: 'flat',
    join: 'joined',
    // 짝수 콧수면 단마다 같은 줄 — 뒤집으면 앞걸어 위에 다시 앞걸어가 온다
    text: ['시작: 사슬 10코', '1단: 한길긴뜨기 10코 (10코)', '2~6단: (앞걸어뜨기 1, 뒤걸어뜨기 1) x 5 (10코)'].join('\n'),
  },
};

export const SHAPE_LABEL: Record<Shape, string> = {
  circle: '원형',
  oval: '타원형',
  square: '사각',
  flat: '평면',
};

export function newId(prefix = 'p'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function newPart(name: string, presetKey = 'circle'): Part {
  const p = PRESETS[presetKey];
  return { id: newId(), name, qty: 1, shape: p.shape, join: p.join, ...(p.flatDir ? { flatDir: p.flatDir } : {}), text: p.text, colors: {} };
}

export function defaultProjectData(): ProjectData {
  const head = newPart('머리', 'amigurumi');
  const arm = { ...newPart('팔', 'circle'), qty: 2 };
  return { parts: [head, arm], activePartId: head.id };
}
