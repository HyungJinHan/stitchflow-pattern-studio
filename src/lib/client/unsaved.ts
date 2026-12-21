import type { ProjectData } from '@/lib/crochet/types';

type Snapshot = { title: string; data: ProjectData };
type Patch = { title?: string; data?: ProjectData };

/**
 * 저장할 수정이 있는가 — 마지막으로 저장한 상태와 실제 내용을 견준다.
 * 어떤 파츠를 보고 있는지(activePartId)는 보기만 바꾼 것이라 수정으로 치지 않는다.
 * 작품 정보(info)도 수정으로 친다.
 * 고쳤다가 원래대로 되돌려 놓아도 수정 없음.
 */
export function hasChanges(saved: Snapshot, patch: Patch): boolean {
  if (patch.title !== undefined && patch.title !== saved.title) return true;
  if (patch.data && JSON.stringify(patch.data.parts) !== JSON.stringify(saved.data.parts)) return true;
  // 작품 정보 칸 (실 · 바늘 · 메모 등)
  if (patch.data && JSON.stringify(patch.data.info ?? null) !== JSON.stringify(saved.data.info ?? null)) return true;
  return false;
}
