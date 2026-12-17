import { STITCHES } from '../stitches';
import type { ParsedPattern } from '../types';
import { childSpans, clamp, evenSpans, inheritSpans, thicknessFor } from './shared';
import type { ChartLayout, InsertSlot, PlacedChain, PlacedStitch, RoundLayout, Span } from './types';

// 평면 배치 (왕복 · 편도, 범위 줄 접기)

export function layoutFlat(parsed: ParsedPattern, oneway = false): ChartLayout {
  const { rounds } = parsed;
  const colGap = 19;
  const foundationN = parsed.start.type === 'chain' ? parsed.start.chains : 0;
  const maxCols = Math.max(foundationN, ...rounds.map((r) => r.tokens.length), 4);
  const W = maxCols * colGap;
  const x0 = 0;
  const xAt = (u: number) => x0 + u * W;

  const foundation: PlacedChain[] = [];
  // 기초 사슬 → 부모 구간 (만든 순서: 왼쪽→오른쪽, 1단은 오른쪽부터 되돌아간다)
  let parents: Span[] = [];
  if (foundationN > 0) {
    const fw = foundationN / maxCols;
    const off = (1 - fw) / 2;
    for (let i = 0; i < foundationN; i++) {
      const a = off + (fw * i) / foundationN;
      const b = off + (fw * (i + 1)) / foundationN;
      foundation.push({ x: xAt((a + b) / 2), y: 0, rot: 0 });
      parents.push({ a, b });
    }
  }

  const out: RoundLayout[] = [];
  let yBase = -8;
  rounds.forEach((round, r) => {
    const tokens = round.tokens;
    // 범위 줄의 둘째 단부터는 그리지 않는다 (코 자리만 이어 받는다)
    const hidden = r > 0 && rounds[r - 1].line === round.line;
    let lastR = r;
    while (lastR + 1 < rounds.length && rounds[lastR + 1].line === round.line) lastR++;
    const thick = thicknessFor(tokens, round.turningChains, 'joined');
    const yTop = yBase - thick;
    const yMid = (yBase + yTop) / 2;
    // 1단(홀수 단)은 ← 방향, 편도는 모든 단 ←
    const rightToLeft = oneway || r % 2 === 0;

    // 왕복: 이전 단의 마지막 코부터 되돌아 뜨므로 부모 순서를 뒤집는다
    // 편도: 이전 단과 같은 쪽(오른쪽)부터 새로 뜨므로 순서 그대로 (기초 사슬은 왼쪽부터 만들어 뒤집는다)
    const ordered = oneway && r > 0 ? [...parents] : [...parents].reverse();
    let spans: Span[];
    if (ordered.length) {
      const lo = Math.min(...ordered.map((p) => Math.min(p.a, p.b)));
      const hi = Math.max(...ordered.map((p) => Math.max(p.a, p.b)));
      const dirParents = ordered.map((p) => (rightToLeft ? { a: Math.max(p.a, p.b), b: Math.min(p.a, p.b) } : { a: Math.min(p.a, p.b), b: Math.max(p.a, p.b) }));
      const inherited = inheritSpans(tokens, dirParents, rightToLeft ? hi : lo, rightToLeft ? lo : hi);
      spans = inherited;
    } else {
      spans = rightToLeft ? evenSpans(tokens, 1, 0) : evenSpans(tokens, 0, 1);
    }
    // 진행 방향 정규화: 오른쪽→왼쪽 단은 a > b
    if (rightToLeft) spans = spans.map((s) => (s.a < s.b ? { a: s.b, b: s.a } : s));

    const stitches: PlacedStitch[] = tokens.map((t, s) => {
      const { a, b } = spans[s];
      return {
        r,
        s,
        sym: t.sym,
        loop: t.loop,
        x: xAt((a + b) / 2),
        y: yMid,
        rot: 0,
        h: thick - 6,
        spread: clamp(Math.abs(b - a) * W * 0.8, 9, 22),
        ...(t.standing ? { standing: Math.max(1, STITCHES[t.sym].height) } : {}),
        ...(t.same ? { same: true } : {}),
      };
    });

    if (hidden) {
      parents = childSpans(tokens, spans.map((s) => ({ a: s.a, b: s.b })));
      return;
    }
    const num = lastR > r ? `${round.number}~${rounds[lastR].number}` : `${round.number}`;

    const edgeX = rightToLeft ? W + colGap * 0.9 : -colGap * 0.9;
    const turning: PlacedChain[] = [];
    for (let c = 0; c < round.turningChains; c++) {
      turning.push({ x: edgeX, y: yBase - (thick * (c + 0.5)) / round.turningChains, rot: 90 });
    }

    const inserts: InsertSlot[] = [];
    for (let s = 0; s < tokens.length - 1; s++) {
      inserts.push({ r, after: s, x: xAt((spans[s].b + spans[s + 1].a) / 2), y: yMid });
    }

    out.push({
      r,
      number: round.number,
      ...(lastR > r ? { last: { r: lastR, number: rounds[lastR].number } } : {}),
      stitches,
      turning,
      slip: null,
      marker: null,
      inserts,
      label: {
        x: rightToLeft ? edgeX + 14 : edgeX - 14,
        y: yMid + 4,
        text: rightToLeft ? `← ${num}` : `${num} →`,
        anchor: rightToLeft ? 'start' : 'end',
      },
      guide: `M${-4},${yTop.toFixed(1)} L${(W + 4).toFixed(1)},${yTop.toFixed(1)}`,
    });

    parents = childSpans(tokens, spans.map((s) => ({ a: s.a, b: s.b })));
    yBase = yTop;
  });

  const yNew = yBase - 26;
  const pad = 70;
  return {
    viewBox: [-pad, yNew - 24, W + pad * 2, -yNew + 24 + 30],
    magicRing: null,
    foundation,
    rounds: out,
    seam: null,
    newRound: { path: `M0,${yNew - 12} H${W} V${yNew + 12} H0 Z`, x: W / 2, y: yNew + 4 },
  };
}
