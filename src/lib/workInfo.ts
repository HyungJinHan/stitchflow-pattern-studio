import type { WorkInfo } from './crochet/types';

/** 접은 «작품 정보» 칸에 보일 한 줄 — 실 이름 · 바늘 · 크기 (빈 칸은 뺀다) */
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
