import { partContext } from './join';
import { lineMarks } from './lineMarks';
import { parsePattern } from './parser';
import type { JoinMode, ParseContext, Part, Project, ProjectData, Shape } from './types';
import { validatePattern } from './validate';
import { addCustomCopies } from './custom';

/** 종합 정리 화면(작품 목록)에 보여 줄 파츠 한 줄 요약 */
export interface PartSummary {
  id: string;
  name: string;
  qty: number;
  shape: Shape;
  join: JoinMode;
  rounds: number;
  /** 마지막 단 콧수 */
  lastStitches: number;
  /** 파츠 하나를 뜨는 데 드는 전체 콧수 (기둥 사슬·빼뜨기 제외) */
  totalStitches: number;
  /** 콧수 검증 오류가 있는지 */
  hasError: boolean;
  /** 오류(콧수 틀림) 줄 수 — 서술형 도안 상태줄 「⚠ 오류 N」과 같은 셈 */
  errors: number;
  /** 주의 줄 수 — 상태줄 「⚠ 주의 N」과 같은 셈 */
  warns: number;
}

export interface ProjectDigest {
  parts: PartSummary[];
  /** 파츠 종류 수 */
  kinds: number;
  /** 수량까지 곱한 전체 조각 수 (예: 팔 ×2 → 2) */
  pieces: number;
  /** 수량까지 곱한 전체 콧수 */
  totalStitches: number;
  hasError: boolean;
  /** 파츠마다 센 오류 · 주의 줄 수를 더한 값 (수량은 곱하지 않는다) */
  errors: number;
  warns: number;
}

export function summarizePart(part: Part, parts: Part[] = []): PartSummary {
  const parsed = parsePattern(part.text, partContext(parts, part.id));
  const report = validatePattern(parsed, { shape: part.shape, join: part.join, flatDir: part.flatDir });
  const marks = lineMarks(part.text, parsed.rounds.map((r) => r.line), report, parsed.warnings);
  return {
    id: part.id,
    name: part.name,
    qty: part.qty,
    shape: part.shape,
    join: part.join,
    rounds: report.rounds.length,
    lastStitches: report.rounds.at(-1)?.stitches ?? 0,
    totalStitches: report.total,
    hasError: !report.ok,
    errors: marks.filter((m) => m.status === 'error').length,
    warns: marks.filter((m) => m.status === 'warn').length,
  };
}

export function summarizeProject(data: ProjectData): ProjectDigest {
  const parts = data.parts.map((p) => summarizePart(p, data.parts));
  return {
    parts,
    kinds: parts.length,
    pieces: parts.reduce((n, p) => n + p.qty, 0),
    totalStitches: parts.reduce((n, p) => n + p.totalStitches * p.qty, 0),
    hasError: parts.some((p) => p.hasError),
    errors: parts.reduce((n, p) => n + p.errors, 0),
    warns: parts.reduce((n, p) => n + p.warns, 0),
  };
}

/** GET /api/projects 가 돌려주는 작품 목록 한 칸 */
export interface ProjectSummary {
  id: string;
  title: string;
  updatedAt: string;
  photoUrl: string | null;
  thumbUrl: string | null;
  digest: ProjectDigest;
  /** 사진이 없을 때 카드에 그릴 대표 파츠(첫 파츠) 도안 */
  preview: PartPreview | null;
  /** 보기 전용 링크 수 (켜 둔 것 · 전체). 링크가 없으면 없음 */
  shares?: { on: number; total: number };
}

/** 카드 미리보기 파츠. 다리 잇기로 시작하면 이을 파츠의 마지막 단 콧수 · 수량을 같이 싣는다 */
export type PartPreview = Pick<Part, 'shape' | 'join' | 'flatDir' | 'aroundView' | 'foldKeep' | 'setView' | 'text' | 'colors' | 'moves' | 'notes'> & {
  joinInfo?: Record<string, { last: number; qty: number }>;
};

const nameKey = (name: string) => name.replace(/\s+/g, '');

/** 미리보기 파츠의 다리 잇기 정보로 파서 문맥을 만든다 */
export function previewContext(preview: PartPreview): ParseContext {
  return { partInfo: (name) => preview.joinInfo?.[nameKey(name)] ?? null };
}

function toPreview(parts: Part[], first: Part): PartPreview {
  const preview: PartPreview = {
    shape: first.shape,
    join: first.join,
    flatDir: first.flatDir,
    ...(first.aroundView ? { aroundView: first.aroundView } : {}),
    ...(first.foldKeep ? { foldKeep: first.foldKeep } : {}),
    ...(first.setView ? { setView: first.setView } : {}),
    text: first.text,
    colors: first.colors,
    ...(first.moves ? { moves: first.moves } : {}),
    ...(first.notes ? { notes: first.notes } : {}),
  };
  const names = parsePattern(first.text).start.join?.names;
  if (names) {
    const ctx = partContext(parts, first.id);
    const info = Object.fromEntries(names.flatMap((n) => {
      const i = ctx.partInfo(n);
      return i ? [[nameKey(n), i]] : [];
    }));
    if (Object.keys(info).length) preview.joinInfo = info;
  }
  return preview;
}

export function toProjectSummary(p: Project): ProjectSummary {
  // 작품에 복사해 둔 내 기호를 알아야 미리보기 · 콧수를 바르게 센다
  addCustomCopies(p.data.symbols);
  const first = p.data.parts[0];
  return {
    id: p.id,
    title: p.title,
    updatedAt: p.updatedAt,
    photoUrl: p.photoUrl,
    thumbUrl: p.thumbUrl ?? p.photoUrl,
    digest: summarizeProject(p.data),
    preview: first ? toPreview(p.data.parts, first) : null,
  };
}
