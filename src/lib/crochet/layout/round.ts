import { type Give, inkAt, makeRoom, pushOut, roomy, rowRoom, widen } from './room';
import { customOf, isCustom } from '../custom';
import { consumeOf, STITCHES } from '../stitches';
import { rotationFor, RoundedRectTrack, ScaledSquareTrack, type Track } from '../track';
import type { ParsedPattern } from '../types';
import { arcNeed, firstOvalRow, nextOvalRow, OVAL_GAP, ovalSpans, ovalSeam, type OvalRow } from './oval';
import { blendSpans, childSpans, clamp, evenSpans, INHERIT_WEIGHT, inheritSpans, isLastSlip, MIN_SPACING, SLIP_OFFSET, thicknessFor } from './shared';
import { cornerGroups, pinCorners, shapeSquareCorners, type SquareSeam, squareSeamOf } from './square';
import type { ChartLayout, InsertSlot, LayoutOptions, PlacedChain, PlacedStitch, RoundLayout, Span } from './types';

// 원형 / 타원형 / 사각 배치 (빼뜨기 마무리 · 나선뜨기 · 다리 잇기)

/** 나선(달팽이) 도식: 첫 코가 매직링에 겹치지 않게 띄우는 거리(px) */
const SPIRAL_START = 10;

export function layoutRound(parsed: ParsedPattern, opts: LayoutOptions): ChartLayout {
  // 타원은 곧은 쪽 코 간격이 기초 사슬 간격이라 밖으로 밀어도 안 벌어진다 — 사슬 간격을 넓힌다
  if (opts.shape === 'oval' && parsed.start.type === 'chain') {
    const L = widen((s) => roundAt(parsed, opts, [], s));
    if (roomy(L)) return L;
    // 둥근 끝은 사슬을 벌려도 그대로라, 그래도 닿으면 원형처럼 바깥으로도 민다 (곧은 쪽은 밀어도 그대로라 사슬 간격과 같이 본다)
    let M = L;
    for (const s of [1, 1.4, 1.8, 2.5]) {
      M = pushOut((push) => roundAt(parsed, opts, push, s));
      if (roomy(M)) break;
    }
    return M;
  }
  if (opts.shape === 'circle' && parsed.start.type !== 'join') {
    return makeRoom(
      (push, give) => roundAt(parsed, opts, push, 1, give),
      (L, r) => 2 * Math.PI * Math.hypot(L.rounds[r].stitches[0].x, L.rounds[r].stitches[0].y),
    );
  }
  return pushOut((push) => roundAt(parsed, opts, push, 1));
}

function roundAt(parsed: ParsedPattern, opts: LayoutOptions, push: number[], chainScale: number, give: Give = []): ChartLayout {
  const { rounds } = parsed;
  const joined = opts.join === 'joined';
  /** 달팽이 도식: 한 단 안에서도 코가 진행할수록 바깥으로 (사각 모티브는 동심 고리 그대로) */
  const spiral = !joined && opts.shape !== 'square';
  const foundationN = parsed.start.type === 'chain' ? parsed.start.chains : 0;

  let track: Track;
  const foundation: PlacedChain[] = [];
  let magicRing: ChartLayout['magicRing'] = null;
  let squareSeam: SquareSeam = 'corner';
  const isJoin = parsed.start.type === 'join';
  let legs: ChartLayout['legs'];
  /** 타원: 줄 맞춰 놓을 수 있는 단의 구역 (못 맞추는 단부터는 null) */
  let ovalRow: OvalRow | null = null;
  /** 타원: 곧은 쪽 길이 · 둥근 끝 반지름 */
  let ovalSide = 0;
  const ovalRho = 7;

  if (isJoin) {
    // 다리 잇기 (12-14 권장안 B): 두 다리 마지막 단을 사슬로 이은 한 바퀴를 스타디움 모양으로 편다.
    //  - 양 끝 반원 = 각 다리 바깥쪽 절반, 위 · 아래 직선 = 다리 안쪽 절반 + 사이 사슬 한쪽
    //  - 반원 반지름은 실제 다리 둘레에서 (r = 콧수 × 간격 / 2π), 직선은 남은 콧수만큼
    //  - 1단 시작은 오른쪽 다리(첫 다리)와 사슬이 만나는 자리 → 첫 다리 바깥 → 사슬 → 둘째 다리 → 사슬
    const pitch = 16;
    const chainsN = parsed.start.chains;
    const legCounts = parsed.start.join?.legs ?? guessLegs(parsed);
    const avg = (legCounts[0] + legCounts[1]) / 2;
    const rho = (avg * pitch) / (2 * Math.PI);
    const sx = ((legCounts[0] + legCounts[1]) / 4 + chainsN) * pitch / 2;
    track = new RoundedRectTrack(sx + rho, rho, rho, 'bottomRight');
    const names = parsed.start.join?.names ?? ['다리'];
    legs = [
      { x: sx, y: 0, r: rho, label: `① ${names[0]} ${legCounts[0]}코` },
      { x: -sx, y: 0, r: rho, label: `② ${names[names.length - 1]} ${legCounts[1]}코` },
    ];
    // 사이 사슬: 두 다리 안쪽 가장자리 사이 한가운데, 둘째 다리 → 첫 다리 쪽으로
    const gapW = Math.max(0, 2 * (sx - rho));
    const step = chainsN > 0 ? Math.min(13, gapW / chainsN) : 0;
    for (let i = 0; i < chainsN; i++) foundation.push({ x: (i - (chainsN - 1) / 2) * step, y: 0, rot: 0 });
  } else if (opts.shape === 'oval' && foundationN > 0) {
    ovalRow = rounds[0] ? firstOvalRow(rounds[0].tokens, foundationN) : null;
    const slots = ovalRow ? ovalRow.count[1] + 1 : foundationN - 1;
    const half = Math.max(0, (slots * (ovalRow ? OVAL_GAP : 13) * chainScale) / 2);
    ovalSide = half * 2;
    // 줄을 맞출 때는 곧은 쪽 코가 사슬 바로 위에 선다 (기초 사슬 = 곧은 쪽 + 양 끝 1코씩)
    const gap = foundationN > 1 ? ovalSide / (foundationN - 1) : 0;
    track = new RoundedRectTrack(half + ovalRho, ovalRho, ovalRho, 'topRight', true);
    // 기초 사슬: 오른쪽(바늘 쪽)에서 왼쪽으로
    for (let i = 0; i < foundationN; i++) foundation.push({ x: half - i * gap, y: 0, rot: 0 });
  } else if (opts.shape === 'square') {
    squareSeam = squareSeamOf(parsed);
    track = new ScaledSquareTrack(16, squareSeam === 'side' ? 0 : -1 / 8);
    if (parsed.start.type !== 'chain') magicRing = { x: 0, y: 0, r: 9 };
  } else {
    track = new RoundedRectTrack(13, 13, 13, 'topCenter');
    if (parsed.start.type === 'chain' && foundationN > 0) {
      // 사슬 고리로 시작하는 원형: 사슬을 작은 원으로 그린다
      for (let i = 0; i < foundationN; i++) {
        const a = -Math.PI / 2 - (2 * Math.PI * i) / foundationN;
        foundation.push({ x: Math.cos(a) * 8, y: Math.sin(a) * 8, rot: (a * 180) / Math.PI + 90 });
      }
    } else {
      magicRing = { x: 0, y: 0, r: 9 };
    }
  }

  const out: RoundLayout[] = [];
  let dBase = spiral ? SPIRAL_START : 0;
  let parents: Span[] = [];
  /** 이음선이 지나는 점: 안쪽 시작점 + 단마다 기둥 사슬 아래 · 위 */
  /** 사각 모티브: 모서리를 맞추느라 돌린 양 — 모서리가 없는 단은 아래 단 것을 물려받아 코 · 이음선이 아래 단과 어긋나지 않게 */
  let lastRot = 0;
  /** 타원: 이음선이 둥근 끝 안에 있으면 그 자리 (모든 단이 같은 방향에 선다) */
  const ovalTurn = ovalRow ? ovalSeam(ovalRow, rounds.slice(1), joined) : 0;
  /** 이전 단 가운데 깊이 — 타원은 깊이마다 둘레 비율이 달라 부모 자리를 이 단 깊이로 바꿔 받는다 */
  let prevMid = 0;
  /** 이전 단의 이음선 여백 — 빼뜨기로 옮길 때 이전 단 코 자리를 트랙 위치로 바꾸는 데 쓴다 */
  let prevG = 0;
  const seamPts: { x: number; y: number }[] = [isJoin ? track.at(0, -4) : { x: 0, y: -track.hh + 4 }];

  /** 나선: 긴 내 기호 때문에 높인 단의 두께 (아니면 0) */
  const raised = rounds.map((q) => {
    if (!spiral) return 0;
    const t = thicknessFor(q.tokens, 0, opts.join);
    const up = rowRoom(q.tokens, t).thick;
    return up > t ? up : 0;
  });

  rounds.forEach((round, r) => {
    const tokens = round.tokens;
    const turning = joined ? round.turningChains : 0;
    const room = rowRoom(tokens, thicknessFor(tokens, turning, opts.join));
    let thick = room.thick;
    // 기둥포함 단: 첫 코(기둥)는 기둥 사슬처럼 12시 이음선 자리에 세우고, 나머지 코만 고르게 놓는다 (문의 #75)
    // 기둥이 들어 있는 내 기호로 시작하는 단도 같다
    const first = tokens[0]?.sym;
    const own = joined && first && isCustom(first) && STITCHES[first].standing ? customOf(first) : null;
    const standing = (!!tokens[0]?.standing || !!own) && tokens.length > 1;
    // 코가 많으면 바깥으로 밀어서 간격 확보
    const n = Math.max(1, tokens.length - (standing ? 1 : 0));
    if (r > 0 && ovalRow) ovalRow = round.moveBy ? null : nextOvalRow(tokens, ovalRow);
    const arcAt = (d: number) => Math.PI * (ovalRho + d);
    if (ovalRow) while (arcAt(dBase + thick / 2) < arcNeed(ovalRow, joined, MIN_SPACING)) thick += 4;
    else while (track.perimeterAt(dBase + thick / 2) < n * MIN_SPACING + (joined ? 2 * MIN_SPACING : 0)) thick += 4;
    /** 코를 그리는 두께 — 나선에서는 아래처럼 바퀴 간격이 이보다 넓을 수 있다 */
    const body = thick;
    // 나선은 바퀴 간격이 서서히 바뀌므로, 높인 단(「위아래」 기호)과 맞닿는 앞뒤 바퀴도 같은 간격으로 벌린다
    if (spiral) thick = Math.max(thick, raised[r - 1] ?? 0, raised[r + 1] ?? 0);
    dBase += push[r] ?? 0;
    const dTop = dBase + thick;
    const dMid = dBase + thick / 2;
    if (r > 0) {
      const same = (u: number) => track.convert(u, prevMid, dMid);
      parents = parents.map((p) => ({ a: same(p.a), b: same(p.b) }));
      lastRot = same(lastRot);
    }
    prevMid = dMid;

    // 코 위치는 0~1 정규 좌표로 계산하고(부모 상속도 이 좌표로), 단마다 이음선 여백 g 만 따로 적용한다.
    // 예전엔 여백까지 비율로 물려받아 바깥 단으로 갈수록 기둥 사슬 옆 빈 공간이 커졌다 (이슈 #7)
    // 부모 위치를 그대로 물려받으면 늘리기 줄기 쪽에 코가 몰리고 사이가 비므로, 고르게 나눈 위치와 섞는다
    // 단 앞 빼뜨기로 자리 옮기기 «빼뜨기 2코로 이동»: 이전 단 코 N개 머리에 빼뜨기(●)를 그리고,
    // 이 단은 N번째 코 다음 자리에서 시작한다 (이음선 · 기둥이 그만큼 돈다). 다음 단도 옮긴 자리에서 이어서 시작한다
    let moveRot: number | null = null;
    const moves: PlacedChain[] = [];
    let pars = parents;
    if (joined && !isJoin && round.moveBy && r > 0 && parents.length > 1) {
      const N = clamp(round.moveBy, 1, parents.length - 1);
      const toU = (c: number) => lastRot + prevG + c * (1 - 2 * prevG);
      for (let i = 0; i < N; i++) {
        const p = track.at(track.convert(toU((parents[i].a + parents[i].b) / 2), dMid, dBase - 2), dBase - 2);
        moves.push({ x: p.x, y: p.y, rot: 0 });
      }
      const pos = parents[N - 1].b;
      moveRot = toU(pos);
      pars = parents
        .map((p) => (p.a < pos - 1e-9 ? { a: p.a - pos + 1, b: p.b - pos + 1 } : { a: p.a - pos, b: p.b - pos }))
        .sort((p, q) => p.a - q.a);
    }
    const even = evenSpans(tokens, 0, 1);
    let norm = r === 0 ? even : blendSpans(inheritSpans(tokens, pars, 0, 1), even, INHERIT_WEIGHT);
    if (standing) {
      // 기둥은 너비 0 (이음선 위), 나머지 코를 0~1 로 다시 펼친다 — 다음 단 기둥도 이 자리를 물려받는다
      const lo = Math.min(norm[1].a, norm[1].b);
      const k = 1 / Math.max(1e-6, 1 - lo);
      norm = norm.map((sp, i) => (i === 0 ? { a: 0, b: 0 } : { a: (sp.a - lo) * k, b: (sp.b - lo) * k }));
    }
    const per = track.perimeterAt(dMid);
    // 내 기호는 그 안의 기둥 사슬이 이음선에 오도록 옆으로 옮겨 놓고, 옮긴 만큼 나머지 코 자리를 비운다
    const post = standing ? own?.parts.find((p) => p.sym === 'ch') : undefined;
    const first0 = first ? room.fit(first, body) : { h: body - 6, up: 0 };
    const shift = post ? clamp((post.x * first0.h) / 18 / per, -0.2, 0.2) : 0;
    if (ovalRow) norm = ovalSpans(tokens, ovalRow, ovalSide, arcAt(dMid), ovalTurn, joined);
    else if (shift) {
      const lo = Math.max(0, shift);
      const k = 1 - Math.abs(shift);
      norm = norm.map((sp, i) => (i === 0 ? sp : { a: lo + sp.a * k, b: lo + sp.b * k }));
    }
    // 기둥 사슬이 코 한 자리를 차지하는 것처럼: 이음선 ~ 첫/마지막 코 중심 = 코 간격 1개
    // 달팽이도 12시 눈금 양옆은 코 간격 1개만 — 예전엔 0.75배씩 더 벌려 코가 눈금에서 떨어져 보였다.
    // 단 번호가 코에 닿으면 nudgeLabels 가 빈 자리로 옮긴다
    const pitch = per / (n + (joined || spiral ? 1 : 0.3));
    const gapPx = joined ? Math.max(8, pitch / 2) : spiral ? Math.max(10, pitch / 2) : pitch * 0.15;
    const g = ovalRow ? 0 : Math.min(0.2, gapPx / per);
    if (give[r]) {
      // 좁은 자리 앞을 비우고, 그만큼 나머지 코 사이를 고르게 좁힌다
      const room = per * (1 - 2 * g);
      const k = 1 - Object.values(give[r]).reduce((a, b) => a + b, 0) / room;
      let gap = 0;
      norm = norm.map((sp, i) => {
        gap += (give[r][i] ?? 0) / room;
        return { a: sp.a * k + gap, b: sp.b * k + gap };
      });
    }
    /** 단을 트랙 위에서 돌리는 양 (사각 모티브 모서리 맞춤에서만 0 이 아니다) */
    let rot = moveRot ?? (ovalRow ? (-ovalTurn * arcAt(dMid)) / per : lastRot);
    const corners = opts.shape === 'square' && !isJoin ? cornerGroups(tokens, round.repeat) : null;
    if (corners) ({ spans: norm, rot } = pinCorners(norm, corners, g, squareSeam));
    lastRot = rot;
    // u 는 단 가운데 깊이의 둘레 비율 — 한 단 안에서는 깊이가 달라도 같은 방향이어야 기둥 사슬 · 빼뜨기가 어긋나지 않는다
    const at = (u: number, d: number) => track.at(track.convert(u + rot, dMid, d), d);
    /** 코 줄이 지나는 깊이 — 동심 고리는 단 가운데, 달팽이는 단 시작(dBase)에서 끝(dTop)까지 고르게 벌어진다 */
    const lane = (u: number) => (spiral ? dBase + thick * u : dMid);
    const spans = norm.map(({ a, b }) => ({ a: g + a * (1 - 2 * g), b: g + b * (1 - 2 * g) }));

    const stitches: PlacedStitch[] = tokens.map((t, s) => {
      const { a, b } = spans[s];
      const u = standing && s === 0 ? shift : (a + b) / 2;
      const { h, up } = room.fit(t.sym, body);
      const p = at(u, lane(u) + up);
      // 기호는 옮긴 만큼 원을 따라 돌아 기둥 사슬도 기운다 — 사슬만 이음선 위에 곧게 세운다
      let postAt: PlacedStitch['post'];
      if (post && s === 0) {
        const q = at(0, dMid + up - (post.y * h) / 18);
        const own = rotationFor(p.nx, p.ny);
        const t = (-own * Math.PI) / 180;
        postAt = { x: (q.x - p.x) * Math.cos(t) - (q.y - p.y) * Math.sin(t), y: (q.x - p.x) * Math.sin(t) + (q.y - p.y) * Math.cos(t), rot: rotationFor(q.nx, q.ny) - own };
      }
      const spanPx = Math.abs(b - a) * track.perimeterAt(STITCHES[t.sym].consume > 1 ? dBase : dTop);
      return {
        r,
        s,
        sym: t.sym,
        loop: t.loop,
        x: p.x,
        y: p.y,
        rot: rotationFor(p.nx, p.ny),
        h,
        spread: clamp(spanPx * 0.8, 9, 22),
        ...(t.standing ? { standing: Math.max(1, STITCHES[t.sym].height) } : {}),
        ...(postAt ? { post: postAt } : {}),
        ...(t.same ? { same: true } : {}),
      };
    });
    if (corners) {
      const cornerU = (squareSeam === 'side' ? [0.125, 0.375, 0.625, 0.875] : [0, 0.25, 0.5, 0.75]);
      shapeSquareCorners(stitches, spans, corners, cornerU, { track, rot, dBase, dTop, pitch, per });
    }

    // 기둥 사슬 (12시 이음선 위로 세로 정렬)
    const turningChains: PlacedChain[] = [];
    for (let c = 0; c < turning; c++) {
      const d = dBase + (thick * (c + 0.5)) / turning;
      const p = at(0, d);
      turningChains.push({ x: p.x, y: p.y, rot: rotationFor(p.nx, p.ny) + 90 });
    }

    // 빼뜨기: 마지막 코를 첫 코(기둥 사슬 꼭대기)에 잇는 코 — 기둥 사슬 바로 옆(마지막 코 쪽)에 붙인다.
    // 예전처럼 마지막 코와 이음선 사이 가운데에 두면 단이 커질수록 사슬에서 멀어져 보였다 (이슈 #7)
    let slip: RoundLayout['slip'] = null;
    if (joined && tokens.length > 0) {
      const d = dTop - 3;
      const dot = at(1 - SLIP_OFFSET / track.perimeterAt(d), d);
      slip = { x: dot.x, y: dot.y };
    } else if (spiral && tokens.length > 0 && r === rounds.length - 1) {
      // 나선뜨기 끝: 마지막 코 다음 코에 빼뜨기 1코로 마무리
      const u = 1 - g / 2;
      const dot = at(u, lane(u));
      slip = { x: dot.x, y: dot.y };
    }

    let marker: PlacedChain | null = null;
    if (!joined && stitches.length && (!spiral || r === 0)) {
      const u0 = (spans[0].a + spans[0].b) / 2;
      const p = at(u0, spiral ? lane(u0) + thick / 2 + 3 : dTop + 3);
      marker = { x: p.x, y: p.y, rot: rotationFor(p.nx, p.ny) };
    }

    let tick: RoundLayout['tick'];
    if (spiral) {
      const t1 = at(0, dBase - 6);
      const t2 = at(0, dBase + 6);
      tick = { x1: t1.x, y1: t1.y, x2: t2.x, y2: t2.y };
    }

    const inserts: InsertSlot[] = [];
    for (let s = 0; s < tokens.length - 1; s++) {
      const u = (spans[s].b + spans[s + 1].a) / 2;
      const p = at(u, lane(u));
      inserts.push({ r, after: s, x: p.x, y: p.y });
    }

    seamPts.push(at(0, dBase), at(0, dTop + (r === rounds.length - 1 ? 6 : 0)));

    // 단 번호는 이음선 왼쪽 (오른쪽은 빼뜨기 자리) · 달팽이는 단이 바뀌는 눈금 왼쪽
    const lp = at(0, spiral ? dBase : dTop - 2);
    out.push({
      r,
      number: round.number,
      stitches,
      turning: turningChains,
      ...(moves.length ? { moves } : {}),
      slip,
      marker,
      ...(tick ? { tick } : {}),
      inserts,
      label: { x: lp.x - (spiral ? 4 : 10), y: lp.y + 4, text: `${round.number}`, anchor: 'end' },
      guide: spiral ? spiralPath((u) => at(u, lane(u))) : track.path(dTop),
    });

    parents = childSpans(tokens, norm, true);
    prevG = g;
    dBase = dTop;
  });

  nudgeLabels(out, opts.shape === 'oval');

  const dNew = dBase + 24;
  const scale = opts.shape === 'square' && !isJoin ? (track.hw + dNew) / track.hw : 1;
  const halfW = Math.max(track.hw * scale, track.hw + dNew) + 30;
  const halfH = Math.max(track.hh * scale, track.hh + dNew) + 40;

  return {
    viewBox: [-halfW, -halfH, halfW * 2, halfH * 2],
    magicRing,
    ...(legs ? { legs } : {}),
    foundation,
    rounds: out,
    seam:
      opts.join === 'joined' && rounds.length
        ? { points: seamPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') }
        : null,
    newRound: { path: track.path(dNew), x: 0, y: -(halfH - 40) - 8 },
  };
}

/** 단 번호가 코 기호에 겹치면(코가 촘촘한 타원 · 작은 원) 겹치지 않는 가까운 자리로 조금 옮긴다 */
function nudgeLabels(rounds: RoundLayout[], oval = false) {
  const pts = rounds.flatMap((r) => [...r.stitches.map((s) => ({ x: s.x, y: s.y })), ...(r.slip ? [r.slip] : []), ...r.turning]);
  const hits = (x: number, y: number, text: string) => {
    const hw = text.length * 3 + 1; // 글자 반 너비 (10px 굵은 숫자)
    const cx = x - hw; // anchor: end
    const cy = y - 3.5;
    return pts.filter((p) => Math.abs(p.x - cx) < hw + 5 && Math.abs(p.y - cy) < 9.5).length;
  };
  for (const r of rounds) {
    const { x, y, text, anchor } = r.label;
    // 가까이에 내 기호가 있거나 타원이면 가운데가 아니라 그려진 선을 피한다 (내 기호는 폭이 제각각이고, 타원은 이음선 바로 옆에 코가 선다)
    const close = rounds.flatMap((q) => q.stitches.filter((s) => Math.hypot(s.x - x, s.y - y) < 60));
    if (anchor === 'end' && (oval || [...close, ...r.stitches].some((s) => isCustom(s.sym)))) {
      r.label = { ...r.label, ...clearSpot(r, rounds, close) };
      continue;
    }
    if (anchor !== 'end' || hits(x, y, text) === 0) continue;
    let best = { x, y, n: hits(x, y, text), d: 0 };
    for (const dy of [0, -3, -6, 3]) {
      for (const dx of [0, -3, -6, -9, -12]) {
        const n = hits(x + dx, y + dy, text);
        const d = Math.hypot(dx, dy);
        if (n < best.n || (n === best.n && d < best.d)) best = { x: x + dx, y: y + dy, n, d };
      }
    }
    r.label = { ...r.label, x: best.x, y: best.y };
  }
}

/** 단 번호를 놓을, 선에 닿지 않는 가장 가까운 자리. 왼쪽이 막혔으면 이음선 오른쪽도 본다 */
function clearSpot(r: RoundLayout, rounds: RoundLayout[], close: PlacedStitch[]): { x: number; y: number } {
  const { x, y, text } = r.label;
  const w = text.length * 6;
  const pts = [
    ...close.flatMap(inkAt),
    ...rounds.flatMap((q) => [
      ...q.turning.flatMap((c) => [[c.x, c.y], [c.x - 4, c.y], [c.x + 4, c.y], [c.x, c.y - 5.4], [c.x, c.y + 5.4]]),
      ...(q.moves ?? []).map((c) => [c.x, c.y]),
      ...(q.slip ? [-3, 0, 3].flatMap((d) => [[q.slip!.x + d, q.slip!.y], [q.slip!.x, q.slip!.y + d]]) : []),
    ]),
  ];
  let best = { x, y, n: Infinity, d: 0 };
  for (let dx = -36; dx <= 36 + w; dx += 3) {
    for (const dy of [0, -3, -6, 3, 6]) {
      const [lx, ly, d] = [x + dx, y + dy, Math.hypot(dx, dy)];
      const n = pts.filter(([px, py]) => px > lx - w - 2 && px < lx + 2 && py > ly - 9.5 && py < ly + 2).length;
      if (n < best.n || (n === best.n && d < best.d)) best = { x: lx, y: ly, n, d };
    }
  }
  return { x: best.x, y: best.y };
}

/** 달팽이 한 바퀴 안내선 (u = 0 → 1 을 잘게 나눠 잇는다) */
function spiralPath(point: (u: number) => { x: number; y: number }): string {
  const STEPS = 96;
  let d = '';
  for (let i = 0; i <= STEPS; i++) {
    const p = point(i / STEPS);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  return d;
}

/** 다리 파트를 못 찾았을 때: 1단 콧수에서 사슬 양쪽을 빼고 반씩 나눈다 */
function guessLegs(parsed: ParsedPattern): [number, number] {
  const first = parsed.rounds[0];
  const used = first ? first.tokens.reduce((n, t, i) => n + (t.sym === 'ch' || isLastSlip(first.tokens, i) ? 0 : consumeOf(t)), 0) : 0;
  const each = Math.max(6, Math.round((used - parsed.start.chains * 2) / 2));
  return [each, each];
}
