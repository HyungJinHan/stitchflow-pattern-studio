import { JOIN_START_LINE, newId, PRESETS } from './presets';
import type { FlatDir, JoinMode, Part, ProjectData, Shape } from './types';

// 새 작품의 첫 도안 바탕 — 파츠 묶음째로 시작한다 (이름 · 수량 · 모양 · 도안)

interface PartSeed {
  name: string;
  qty?: number;
  shape: Shape;
  join: JoinMode;
  flatDir?: FlatDir;
  text: string;
}

export interface ProjectTemplate {
  key: 'doll' | 'bag' | 'scarf' | 'blanket' | 'coaster' | 'blank';
  parts: PartSeed[];
}

const fromPreset = (name: string, key: string, qty = 1): PartSeed => {
  const p = PRESETS[key];
  return { name, qty, shape: p.shape, join: p.join, ...(p.flatDir ? { flatDir: p.flatDir } : {}), text: p.text };
};

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    key: 'doll',
    parts: [
      fromPreset('머리', 'ball'),
      {
        name: '몸통',
        shape: 'circle',
        join: 'spiral',
        text: [
          JOIN_START_LINE,
          '1단: 짧은뜨기 30코 (30코)',
          '2~4단: 짧은뜨기 30코 (30코)',
          '5단: (짧은뜨기 3, 줄이기 1) x 6 (24코)',
          '6~7단: 짧은뜨기 24코 (24코)',
          '8단: (짧은뜨기 2, 줄이기 1) x 6 (18코)',
        ].join('\n'),
      },
      {
        name: '팔',
        qty: 2,
        shape: 'circle',
        join: 'spiral',
        text: ['시작: 매직링', '1단: 짧은뜨기 6코 (6코)', '2~6단: 짧은뜨기 6코 (6코)'].join('\n'),
      },
      {
        name: '다리',
        qty: 2,
        shape: 'circle',
        join: 'spiral',
        text: ['시작: 매직링', '1단: 짧은뜨기 6코 (6코)', '2단: 늘리기 6번 (12코)', '3~5단: 짧은뜨기 12코 (12코)'].join('\n'),
      },
    ],
  },
  {
    key: 'bag',
    parts: [
      {
        name: '바닥',
        shape: 'oval',
        join: 'joined',
        text: [
          '시작: 사슬 8코',
          '1단: 짧은뜨기 6코, 3코 늘리기 1, 짧은뜨기 5코, 늘리기 1 (16코)',
          '2단: 늘리기 1, 짧은뜨기 5코, 늘리기 3번, 짧은뜨기 5코, 늘리기 2번 (22코)',
        ].join('\n'),
      },
      // 옆면은 바닥 마지막 단(22코)에 이어 빙 둘러 뜬다 — 펼친 그림으로 (문의 #127). 콧수를 바닥에 맞춰 22코
      {
        name: '옆면',
        shape: 'flat',
        join: 'joined',
        flatDir: 'round',
        text: [
          '시작: 사슬 22코 원형코, 오른쪽에서 15코째부터',
          '1단: 짧은뜨기 22코 (22코)',
          '2~12단: 한길긴뜨기 22코 (22코)',
          '13단: 짧은뜨기 22코 (22코)',
        ].join('\n'),
      },
      {
        name: '손잡이',
        qty: 2,
        shape: 'flat',
        join: 'joined',
        text: ['시작: 사슬 40코', '1~3단: 짧은뜨기 40코 (40코)'].join('\n'),
      },
    ],
  },
  {
    key: 'scarf',
    parts: [
      {
        name: '본판',
        shape: 'flat',
        join: 'joined',
        // 범위 줄이라 평면 도식에서 한 단으로 접힌다
        text: ['시작: 사슬 19코', '1단: 짧은뜨기 19코 (19코)', '2~120단: 뒷이랑 짧은뜨기 19코 (19코)'].join('\n'),
      },
      {
        name: '끝 장식',
        qty: 2,
        shape: 'flat',
        join: 'joined',
        text: [
          '시작: 사슬 19코',
          '1단: 짧은뜨기 19코 (19코)',
          '2단: 짧은뜨기 1, (건너뛰기 2, 조개뜨기 1, 건너뛰기 2, 짧은뜨기 1) x 3 (19코)',
        ].join('\n'),
      },
    ],
  },
  {
    key: 'blanket',
    parts: [
      {
        name: '본판',
        shape: 'flat',
        join: 'joined',
        text: [
          '시작: 사슬 25코',
          '1단: 짧은뜨기 25코 (25코)',
          '2단: 짧은뜨기 1, (한길긴뜨기 3코 구슬뜨기 1, 짧은뜨기 1) x 12 (25코)',
          '3단: 짧은뜨기 25코 (25코)',
          '# 2~3단을 원하는 길이만큼 되풀이',
        ].join('\n'),
      },
      {
        name: '테두리',
        qty: 2,
        shape: 'flat',
        join: 'joined',
        text: ['시작: 사슬 25코', '1~2단: 짧은뜨기 25코 (25코)', '3단: (짧은뜨기 3, 피코뜨기 1) x 8, 짧은뜨기 1 (25코)'].join('\n'),
      },
    ],
  },
  {
    key: 'coaster',
    parts: [
      {
        name: '코스터',
        shape: 'circle',
        join: 'joined',
        text: [
          '시작: 원형뜨기',
          '1단: 짧은뜨기 6코 (6코)',
          '2단: 늘리기 6번 (12코)',
          '3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)',
          '4단: (짧은뜨기 2, 늘리기 1) x 6 (24코)',
          '5단: (짧은뜨기 3, 늘리기 1) x 6 (30코)',
          '6단: (짧은뜨기 4, 늘리기 1) x 6 (36코)',
        ].join('\n'),
      },
    ],
  },
  // 빈 작품 — 도안 칸이 비어 있어 «어떻게 시작할까요?» 에서 바로 고른다
  { key: 'blank', parts: [{ name: '파츠 1', shape: 'circle', join: 'joined', text: '' }] },
];

export function projectFromTemplate(key: ProjectTemplate['key']): ProjectData {
  const tpl = PROJECT_TEMPLATES.find((x) => x.key === key) ?? PROJECT_TEMPLATES[0];
  const parts: Part[] = tpl.parts.map((s) => ({
    id: newId(),
    name: s.name,
    qty: s.qty ?? 1,
    shape: s.shape,
    join: s.join,
    ...(s.flatDir ? { flatDir: s.flatDir } : {}),
    text: s.text,
    colors: {},
  }));
  return { parts, activePartId: parts[0].id };
}
