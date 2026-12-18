import type { Project } from '@/lib/crochet/types';

/**
 * 체험(/try) 예시 «곰돌이 인형» — 아미구루미에서 가장 흔한 짧은뜨기 곰.
 * 앱 코드 안에 두어 DB 와 상관없이 열린다. 모든 파츠가 콧수 통과여야 한다 (bear.test.ts).
 */
export const DEMO_PROJECT: Project = {
  id: 'demo-bear',
  title: '곰돌이 인형 (예시)',
  photoUrl: null,
  updatedAt: '2026-12-18T00:00:00.000Z',
  data: {
    activePartId: 'head',
    parts: [
      {
        id: 'head',
        name: '머리',
        qty: 1,
        shape: 'circle',
        join: 'spiral',
        colors: {},
        text: [
          '시작: 매직링',
          '1단: 짧은뜨기 6코 (6코)',
          '2단: 늘리기 6번 (12코)',
          '3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)',
          '4단: (짧은뜨기 2, 늘리기 1) x 6 (24코)',
          '5단: (짧은뜨기 3, 늘리기 1) x 6 (30코)',
          '6~10단: 짧은뜨기 30코 (30코)',
          '11단: (짧은뜨기 3, 줄이기 1) x 6 (24코)',
          '12단: (짧은뜨기 2, 줄이기 1) x 6 (18코)',
          '13단: (짧은뜨기 1, 줄이기 1) x 6 (12코)',
          '14단: 줄이기 6번 (6코)',
        ].join('\n'),
      },
      {
        id: 'muzzle',
        name: '주둥이',
        qty: 1,
        shape: 'circle',
        join: 'spiral',
        colors: {},
        text: [
          '시작: 매직링',
          '1단: 짧은뜨기 6코 (6코)',
          '2단: 늘리기 6번 (12코)',
          '3단: 짧은뜨기 12코 (12코)',
        ].join('\n'),
      },
      {
        id: 'ear',
        name: '귀',
        qty: 2,
        shape: 'circle',
        join: 'joined',
        colors: {},
        text: [
          '시작: 원형뜨기',
          '1단: 짧은뜨기 6코 (6코)',
          '2단: 늘리기 6번 (12코)',
          '3단: 짧은뜨기 12코 (12코)',
        ].join('\n'),
      },
      {
        id: 'body',
        name: '몸통',
        qty: 1,
        shape: 'circle',
        join: 'spiral',
        colors: {},
        text: [
          '시작: 매직링',
          '1단: 짧은뜨기 6코 (6코)',
          '2단: 늘리기 6번 (12코)',
          '3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)',
          '4단: (짧은뜨기 2, 늘리기 1) x 6 (24코)',
          '5~8단: 짧은뜨기 24코 (24코)',
          '9단: (짧은뜨기 2, 줄이기 1) x 6 (18코)',
          '10단: 짧은뜨기 18코 (18코)',
        ].join('\n'),
      },
      {
        id: 'arm',
        name: '팔',
        qty: 2,
        shape: 'circle',
        join: 'spiral',
        colors: {},
        text: [
          '시작: 매직링',
          '1단: 짧은뜨기 6코 (6코)',
          '2단: (짧은뜨기 1, 늘리기 1) x 3 (9코)',
          '3~6단: 짧은뜨기 9코 (9코)',
        ].join('\n'),
      },
      {
        id: 'leg',
        name: '다리',
        qty: 2,
        shape: 'circle',
        join: 'spiral',
        colors: {},
        text: [
          '시작: 매직링',
          '1단: 짧은뜨기 6코 (6코)',
          '2단: 늘리기 6번 (12코)',
          '3~5단: 짧은뜨기 12코 (12코)',
        ].join('\n'),
      },
    ],
  },
};
