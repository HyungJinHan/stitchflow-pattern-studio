import { STITCHES } from './stitches';
import type { FlatDir, ParsedPattern, Round, Shape } from './types';
import type { PatternReport } from './validate';

// 게이지로 크기 짐작 (목업 4) — 작품 정보 «게이지» 칸 하나만 읽는다. 결과는 언제나 «약».
//
//   «20코 22단» · «20/22» · «10cm 20코 22단» · «5cm에 10코 11단» · «20 sts 22 rows»
//   게이지를 잰 뜨기는 칸에 함께 적는다 «20코 22단 (한길긴뜨기)» — 없으면 짧은뜨기로 본다

export interface Gauge {
  /** per cm 안의 코 · 단 수 */
  sts: number;
  rows: number;
  per: number;
  /** 게이지를 잰 뜨기의 높이 (짧은 1 · 긴 2 · 한길 3 · 두길 4) */
  base: number;
  baseName: string;
}

const BASES: [RegExp, number, string][] = [
  [/세길\s*긴|dtr/i, 5, '세길긴뜨기'],
  [/두길\s*긴|(?<![a-z])tr(?![a-z])|treble/i, 4, '두길긴뜨기'],
  [/한길\s*긴|(?<![a-z])dc(?![a-z])|double\s*crochet/i, 3, '한길긴뜨기'],
  [/긴\s*뜨기|hdc|half\s*double/i, 2, '긴뜨기'],
];

/** 게이지 칸 글 → 숫자 (못 읽으면 null) */
export function parseGauge(raw: string | undefined): Gauge | null {
  const s = (raw ?? '').trim();
  if (!s) return null;
  const pm = s.match(/(\d+(?:\.\d+)?)\s*(?:cm|센티)/i);
  const per = pm ? parseFloat(pm[1]) : 10;
  const rest = pm ? s.replace(pm[0], ' ') : s;
  let sts: number | null = null;
  let rows: number | null = null;
  const st = rest.match(/(\d+(?:\.\d+)?)\s*(?:코|sts?|stitches)/i);
  const rw = rest.match(/(\d+(?:\.\d+)?)\s*(?:단|열|줄|rows?|rnds?|rounds?)/i);
  if (st) sts = parseFloat(st[1]);
  if (rw) rows = parseFloat(rw[1]);
  if (sts == null || rows == null) {
    // «20/22» · «20 x 22» · «20, 22»
    const sl = rest.match(/(\d+(?:\.\d+)?)\s*[/x×,]\s*(\d+(?:\.\d+)?)/i);
    if (!sl) return null;
    sts = parseFloat(sl[1]);
    rows = parseFloat(sl[2]);
  }
  if (!(sts > 0 && rows > 0 && per > 0) || sts > 200 || rows > 200) return null;
  const b = BASES.find(([re]) => re.test(s));
  return { sts, rows, per, base: b?.[1] ?? 1, baseName: b?.[2] ?? '짧은뜨기' };
}

/** 단의 높이 (그 단에서 가장 많이 뜬 코의 높이 — 사슬 · 빼뜨기는 빼고) */
function roundHeight(r: Round): number {
  const tally = new Map<number, number>();
  for (const t of r.tokens) {
    const info = STITCHES[t.sym];
    if (!info?.counted) continue;
    const h = Math.max(1, info.height);
    tally.set(h, (tally.get(h) ?? 0) + 1);
  }
  let best = 1;
  let n = -1;
  for (const [h, c] of tally) if (c > n || (c === n && h > best)) [best, n] = [h, c];
  return best;
}

export type SizeKind = 'circle' | 'bowl' | 'doll' | 'oval' | 'square' | 'flat' | 'tube';

export interface SizeResult {
  kind: SizeKind;
  /** 큰 글씨 한 줄 «지름 약 11cm» · 상태 줄에도 */
  main: string;
  /** 회색 설명 */
  notes: string[];
  /** 크기 확인이 많이 어긋나면 (물결 · 오목) */
  warn?: string;
  /** 거꾸로 계산의 기준 «지름» · «높이» · «세로» · «한 변» */
  target: string;
  /** 목표 cm → 몇 단 (그리고 원형이면 마지막 단 콧수) */
  reverse: (cm: number) => { rounds: number; stitches?: number } | null;
}

const fmt = (cm: number) => {
  const v = Math.round(cm * 2) / 2;
  return `${Number.isInteger(v) ? v : v.toFixed(1)}cm`;
};
const HEIGHT_NAME = ['', '짧은뜨기', '긴뜨기', '한길긴뜨기', '두길긴뜨기', '세길긴뜨기'];

/** 지금 파츠가 몇 cm쯤 되는지 (단이 없으면 null) */
export function estimateSize(
  g: Gauge,
  parsed: ParsedPattern,
  report: PatternReport,
  part: { shape: Shape; flatDir?: FlatDir },
): SizeResult | null {
  const rounds = parsed.rounds;
  const counts = report.rounds.map((r) => r.stitches);
  if (!rounds.length || counts.length !== rounds.length) return null;
  const stPerCm = g.sts / g.per;
  const rowCm = g.per / g.rows;
  const heights = rounds.map(roundHeight);
  /**
   * 단마다 높이 (cm) — 게이지를 잰 뜨기보다 키가 큰 단은 그만큼 더.
   * 비율은 (기둥 사슬 + 1): 짧은 2 · 긴 3 · 한길 4 · 두길 5 — 짧은뜨기 게이지에서 한길긴뜨기 단은 2배.
   * (기둥 사슬 수 1 · 2 · 3 그대로 쓰면 한길긴뜨기 원이 둘레보다 30% 크게 나온다)
   */
  const ratio = (h: number) => (h + 1) / (g.base + 1);
  const rh = heights.map((h) => rowCm * ratio(h));
  const sum = (from = 0, to = rh.length) => rh.slice(from, to).reduce((a, b) => a + b, 0);
  const notes: string[] = [`${rounds.length}단`];
  const tall = [...new Set(heights.filter((h) => h !== g.base))];
  if (tall.length) notes.push(`${tall.map((h) => HEIGHT_NAME[h] ?? `${h}`).join(' · ')} 단은 ${g.baseName}의 ${tall.map((h) => `${+ratio(h).toFixed(2)}`).join(' · ')}배 높이로 셈`);
  const lastH = rh[rh.length - 1];
  const max = Math.max(...counts);
  const iMax = counts.indexOf(max);
  const last = counts[counts.length - 1];
  const perRows = (cm: number) => Math.max(1, Math.round(cm / lastH));

  if (part.shape === 'flat') {
    const h = sum();
    if (part.flatDir === 'round') {
      const circ = max / stPerCm;
      return {
        kind: 'tube',
        main: `둘레 약 ${fmt(circ)} · 높이 약 ${fmt(h)}`,
        notes: [...notes, `한 단 ${max}코 · 지름 약 ${fmt(circ / Math.PI)}`],
        target: '높이',
        reverse: (cm) => ({ rounds: perRows(cm) }),
      };
    }
    return {
      kind: 'flat',
      main: `약 ${fmt(max / stPerCm).replace('cm', '')} × ${fmt(h)}`,
      notes: [...notes, `가로 ${max}코 × 세로`],
      target: '세로',
      reverse: (cm) => ({ rounds: perRows(cm) }),
    };
  }
  if (part.shape === 'square') {
    const side = 2 * sum();
    const check = last / 4 / stPerCm;
    return {
      kind: 'square',
      main: `한 변 약 ${fmt(side)}`,
      notes: [...notes, `마지막 단 ${last}코로 재면 한 변 약 ${fmt(check)}`],
      warn: off(side, check) ? '두 계산이 많이 달라요. 모서리가 들뜨거나 오므라들 수 있어요.' : undefined,
      target: '한 변',
      reverse: (cm) => ({ rounds: perRows(cm / 2) }),
    };
  }
  if (part.shape === 'oval') {
    const short = 2 * sum();
    const long = parsed.start.chains / stPerCm + short;
    return {
      kind: 'oval',
      main: `약 ${fmt(long).replace('cm', '')} × ${fmt(short)}`,
      notes: [...notes, `기초 사슬 ${parsed.start.chains}코 · 긴 쪽 × 짧은 쪽`],
      target: '짧은 쪽',
      reverse: (cm) => ({ rounds: perRows(cm / 2) }),
    };
  }

  // 원형: 늘리기가 끝난 단(가장 콧수가 많은 첫 단)까지가 바닥, 그 뒤는 옆면
  const flatR = sum(0, iMax + 1);
  const after = rounds.length - 1 - iMax;
  const circleReverse = (cm: number) => {
    const n = perRows(cm / 2);
    return { rounds: n, stitches: Math.round(cm * Math.PI * stPerCm) };
  };
  if (after > 0 && last < max * 0.85) {
    return {
      kind: 'doll',
      main: `가장 넓은 둘레 약 ${fmt(max / stPerCm)} · 높이 약 ${fmt(sum())}`,
      notes: [...notes, `가장 많은 단 ${max}코 · 솜을 넣는 양에 따라 달라져요`],
      target: '높이',
      reverse: (cm) => ({ rounds: perRows(cm) }),
    };
  }
  if (after > 0) {
    return {
      kind: 'bowl',
      main: `바닥 지름 약 ${fmt(2 * flatR)} · 높이 약 ${fmt(sum(iMax + 1))}`,
      notes: [...notes, `${iMax + 1}단까지 바닥 · 그 뒤 ${after}단은 옆면`],
      target: '바닥 지름',
      reverse: circleReverse,
    };
  }
  const d = 2 * flatR;
  const check = last / stPerCm / Math.PI;
  return {
    kind: 'circle',
    main: `지름 약 ${fmt(d)}`,
    notes: [...notes, `마지막 단 ${last}코로 재면 약 ${fmt(check)}`],
    warn: off(d, check) ? (check > d ? '콧수에 비해 단이 낮아 가장자리가 물결질 수 있어요.' : '콧수에 비해 단이 높아 가운데가 오목해질 수 있어요.') : undefined,
    target: '지름',
    reverse: circleReverse,
  };
}

/** 두 계산이 20% 넘게 다르면 */
function off(a: number, b: number): boolean {
  return Math.abs(a - b) / Math.max(a, b) > 0.2;
}
