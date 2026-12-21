import type { WorkInfo } from './crochet/types';

/** 접은 「작품 정보」 칸에 보일 한 줄 — 실 이름 · 바늘 · 크기 (빈 칸은 뺀다) */
export function infoPeek(info: WorkInfo | undefined): string {
  if (!info) return '';
  // 실 이름 뒤 색 이름은 쉼표 · 빗금 · 가운데 점 어느 것으로 나눠도 된다 («밀크코튼, 아이보리» → «밀크코튼»)
  const yarn = info.yarn?.split(/[·,/]/)[0].trim();
  // «5호 (3.0mm)» → «5호 바늘» · «코바늘 4mm» 는 그대로
  const hookHead = info.hook?.split('(')[0].trim();
  const hook = hookHead ? (hookHead.includes('바늘') ? hookHead : `${hookHead} 바늘`) : '';
  return [yarn, hook, info.size?.trim()].filter(Boolean).join(' · ');
}

/** 빈 칸을 지운 작품 정보 — 모두 비면 undefined (작품 데이터에 빈 묶음을 남기지 않는다) */
export function cleanInfo(info: WorkInfo): WorkInfo | undefined {
  const out: WorkInfo = {};
  for (const [k, v] of Object.entries(info) as [keyof WorkInfo, string | undefined][]) {
    if (v && v.trim()) out[k] = v;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** 완성 크기 단위 — 숫자 칸 옆에서 고른다 */
export const SIZE_UNITS = ['cm', 'm'] as const;
export type SizeUnit = (typeof SIZE_UNITS)[number];

/**
 * 저장된 완성 크기 글(«10cm», «1.5m»)을 숫자 · 단위로 나눈다.
 * 숫자 칸이 생기기 전에 적은 글(«지름 10cm» 처럼 다른 말이 섞인 것)은 plain 이 false — 고치면 그 글은 메모 끝으로 옮긴다.
 */
export function splitSize(text: string | undefined): { num: string; unit: SizeUnit; plain: boolean } {
  const s = text?.trim() ?? '';
  const m = s.match(/^(\d+(?:\.\d*)?)\s*(cm|m)?$/i);
  if (m) return { num: m[1], unit: (m[2]?.toLowerCase() as SizeUnit) ?? 'cm', plain: true };
  const any = s.match(/(\d+(?:\.\d+)?)\s*(cm|m)?/i);
  return { num: any?.[1] ?? '', unit: (any?.[2]?.toLowerCase() as SizeUnit) ?? 'cm', plain: !s };
}

/** 숫자 칸에 칠 수 있는 글만 남긴다 — 숫자와 소수점 하나 */
export function onlyNumber(raw: string): string {
  const s = raw.replace(/[^\d.]/g, '');
  const i = s.indexOf('.');
  return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '');
}

export const joinSize = (num: string, unit: SizeUnit) => (num ? `${num}${unit}` : '');
