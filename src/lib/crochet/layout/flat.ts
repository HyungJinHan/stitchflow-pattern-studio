import { STITCHES } from '../stitches';
import { afterBand, bandAt, inFoldedSet, labelRoom } from '../setRepeat';
import type { AroundView, ParsedPattern } from '../types';
import { rowRoom, widen } from './room';
import { childSpans, clamp, evenSpans, inheritSpans, parentNeed, thicknessFor } from './shared';
import type { ChartLayout, InsertSlot, PlacedChain, PlacedStitch, RoundLayout, SetBand, Span } from './types';

// 평면 배치 (왕복 · 편도, 범위 줄 접기)

export function layoutFlat(parsed: ParsedPattern, oneway = false, setView?: AroundView): ChartLayout {
  return widen((s) => flatAt(parsed, oneway, 19 * s, setView));
}

function flatAt(parsed: ParsedPattern, oneway: boolean, colGap: number, setView?: AroundView): ChartLayout {
  const { rounds } = parsed;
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
  const sets: SetBand[] = [];
  /**
   * 왕복에서 «N코 남기고 돌아서기» 로 남긴 이전 단 코 자리 — 그 단이 가던 쪽 끝에 남는다.
   * side 가 같은(같은 쪽으로 가는) 뒤 단이 자기 부모 코를 다 뜬 뒤 가까운 것부터 이어서 뜬다.
   */
  const pending: { side: number; spans: Span[] }[] = [];
  let yBase = -8;
  rounds.forEach((round, r) => {
    const tokens = round.tokens;
    // 범위 줄의 둘째 단부터는 그리지 않는다 (코 자리만 이어 받는다)
    const hidden = !round.set && r > 0 && rounds[r - 1].line === round.line;
    let lastR = r;
    while (!round.set && lastR + 1 < rounds.length && rounds[lastR + 1].line === round.line) lastR++;
    const room = rowRoom(tokens, thicknessFor(tokens, round.turningChains, 'joined'));
    const thick = room.thick;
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
      const orient = (p: Span) => (rightToLeft ? { a: Math.max(p.a, p.b), b: Math.min(p.a, p.b) } : { a: Math.min(p.a, p.b), b: Math.max(p.a, p.b) });
      let dirParents = ordered.map(orient);
      let [from, to] = rightToLeft ? [hi, lo] : [lo, hi];
      if (!oneway) {
        const need = parentNeed(tokens);
        const side = r % 2;
        if (round.leave && need < dirParents.length) {
          // 가던 쪽 끝의 남긴 코 자리는 비워 두고, 뒤 단이 이어 뜰 수 있게 남겨 둔다
          const left = dirParents.slice(need);
          dirParents = dirParents.slice(0, need);
          pending.push({ side, spans: left.map((p) => ({ a: Math.min(p.a, p.b), b: Math.max(p.a, p.b) })) });
        } else if (need > dirParents.length) {
          // 같은 쪽으로 가며 앞서 남겨 둔 코까지 이어서 뜬다 (가까운 것부터)
          let extra = need - dirParents.length;
          for (let k = pending.length - 1; k >= 0 && extra > 0; k--) {
            if (pending[k].side !== side) continue;
            const near = [...pending[k].spans].sort((p, q) => (rightToLeft ? q.a - p.a : p.a - q.a));
            const take = near.slice(0, extra);
            dirParents = [...dirParents, ...take.map(orient)];
            pending[k].spans = near.slice(take.length);
            extra -= take.length;
            if (pending[k].spans.length === 0) pending.splice(k, 1);
          }
        }
        if (dirParents.length) [from, to] = [dirParents[0].a, dirParents[dirParents.length - 1].b];
      }
      const inherited = inheritSpans(tokens, dirParents, from, to);
      spans = inherited;
    } else {
      spans = rightToLeft ? evenSpans(tokens, 1, 0) : evenSpans(tokens, 0, 1);
    }
    // 진행 방향 정규화: 오른쪽→왼쪽 단은 a > b
    if (rightToLeft) spans = spans.map((s) => (s.a < s.b ? { a: s.b, b: s.a } : s));

    const stitches: PlacedStitch[] = tokens.map((t, s) => {
      const { a, b } = spans[s];
      const { h, up } = room.fit(t.sym, thick);
      return {
        r,
        s,
        sym: t.sym,
        loop: t.loop,
        x: xAt((a + b) / 2),
        y: yMid - up,
        rot: 0,
        h,
        spread: clamp(Math.abs(b - a) * W * 0.8, 9, 22),
        ...(t.standing ? { standing: Math.max(1, STITCHES[t.sym].height) } : {}),
        ...(t.same ? { same: true } : {}),
      };
    });

    if (inFoldedSet(round, setView)) {
      parents = childSpans(tokens, spans.map((s) => ({ a: s.a, b: s.b })));
      const band = bandAt(rounds, r, yBase, W, W + colGap * 0.9 + 14);
      if (band) {
        sets.push(band);
        yBase = afterBand(band);
      }
      return;
    }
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
  // 간격을 넓히면 단 번호도 바깥으로 밀리므로 그만큼 여백을 더 둔다
  const pad = 70 + Math.max(0, colGap - 19) * 0.9 + labelRoom([...out.map((o) => o.label.text), ...sets.map((b) => `${b.first}~${b.last}`)], 70 - 19 * 0.9 - 14);
  return {
    viewBox: [-pad, yNew - 24, W + pad * 2, -yNew + 24 + 30],
    magicRing: null,
    foundation,
    rounds: out,
    ...(sets.length ? { sets } : {}),
    seam: null,
    newRound: { path: `M0,${yNew - 12} H${W} V${yNew + 12} H0 Z`, x: W / 2, y: yNew + 4 },
  };
}
