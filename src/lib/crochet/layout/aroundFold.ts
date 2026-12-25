import type { ChartLayout, FoldGap, PlacedStitch, RoundLayout } from './types';

// 둘레뜨기 가운데 생략 (문의 #127, 목업 2): 한 바퀴가 긴 원통을 펼쳐 그릴 때
//  - 단마다 기둥(단 시작) 양옆 keep 코만 그린다: 왼쪽이 그 단의 첫 시작, 오른쪽이 한 바퀴 돌아와 끝나는 부분
//  - 보일 칸은 모든 단의 시작 자리 양옆을 모은 것 — 모든 단이 같은 칸을 그려 위아래 코가 같은 줄에 쌓인다
//  - 가운데에 그 단만 다른 코나 실 색을 칠한 코가 있으면 그 칸도 보인다. 모든 단에서 똑같이 반복되는 칸만 접는다
//  - 연달아 접힌 칸은 물결 상자 하나(«27코»). 오른쪽 끝(1코째)을 감싸는 생략은 오른쪽 끝에 둔다 (원통이라 양 끝은 이어진다)
//  - 다른 코가 섞여도 «몇 코 세트» 로 되풀이되면(«(한길긴뜨기 3, 앞걸어뜨기 1) x 15») 세트 단위로 접는다 — 더 많이 접히는 쪽을 쓴다
//  - 도안 글은 그대로, 보기만 바뀐다. 칸 하나 = colGap, 기초 사슬 칸 수 = 한 바퀴 칸 수일 때만 접는다

/** 이보다 짧은 생략은 접지 않고 그린다 (물결 상자가 코 몇 개보다 넓다) */
const MIN_GAP = 6;

export interface FoldInput {
  layout: ChartLayout;
  /** 한 바퀴 칸 수 · 칸 너비 · 한 바퀴 너비 (W = cols · colGap) */
  cols: number;
  colGap: number;
  keep: number;
  /** 모든 단의 콧수(사슬 포함)가 한 바퀴 칸 수와 같다 — 이때만 세트 단위로 접는다 (늘리기 · 줄이기가 있으면 접은 코 수가 단마다 다르다) */
  even: boolean;
  colors?: Record<string, string>;
}

const sigOf = (st: PlacedStitch, colors?: Record<string, string>) =>
  `${st.sym}|${st.loop ?? ''}|${st.standing ?? ''}|${st.same ? 1 : ''}|${colors?.[`${st.r}-${st.s}`] ?? ''}`;

/**
 * 세트로 되풀이되는 무늬에서 보일 칸 — 단 시작 자리부터 p 칸씩 끊어, 모든 단에서 가장 흔한 세트와 똑같은 묶음만 접는다.
 *  접히는 묶음 바로 앞에는 그 세트를 한 번은 그려 둔다 (무엇이 되풀이되는지 보이게). 접을 것이 없으면 null
 */
function visibleBySet(rounds: RoundLayout[], cols: number, colOf: (x: number) => number, right: (c: number) => number, colGap: number, keep: number, colors?: Record<string, string>): boolean[] | null {
  const seams = rounds.flatMap((r) => (r.seamHandle ? [r.seamHandle.from - 1] : []));
  if (!seams.length) return null;
  const mod = (c: number) => ((c % cols) + cols) % cols;
  const o = seams[0];
  // 단마다 칸의 모양 (시작 자리부터). 기둥포함 첫 코는 기둥이 서는 보통 코로 본다
  const rows = rounds.map((round) => {
    const m = new Array<string>(cols).fill('');
    for (const st of round.stitches) {
      const c = colOf(st.x);
      m[mod(c - o)] += `${sigOf({ ...st, standing: undefined }, colors)}@${Math.round(((right(c) - st.x) / colGap) * 12)},`;
    }
    return m;
  });
  let best: boolean[] | null = null;
  let most = 0;
  for (let p = 2; p <= cols / 3; p++) {
    const blocks = Math.floor(cols / p);
    const show = new Array<boolean>(blocks).fill(false);
    const odd = new Array<boolean>(blocks).fill(false);
    for (const m of rows) {
      const keys = show.map((_, b) => m.slice(b * p, b * p + p).join('/'));
      const count = new Map<string, number>();
      for (const k of keys) count.set(k, (count.get(k) ?? 0) + 1);
      const common = [...count].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
      keys.forEach((k, b) => k !== common && (odd[b] = true));
    }
    for (const s of seams) {
      for (let i = 0; i < keep; i++) {
        for (const c of [mod(s + i - o), mod(s - 1 - i - o)]) if (c < blocks * p) show[Math.floor(c / p)] = true;
      }
    }
    // 나누어떨어지지 않고 남은 칸은 늘 보인다 — 그 앞 세트도 하나 그린다
    show[0] = show[blocks - 1] = true;
    for (let b = 0; b < blocks; b++) if (odd[b]) show[b] = true;
    for (let b = 1; b < blocks; b++) if (!odd[b] && odd[b - 1]) show[b] = true;
    // 짧은 묶음은 접지 않는다
    let hidden = 0;
    for (let b = 0; b < blocks; ) {
      let e = b;
      while (e < blocks && !show[e]) e++;
      if ((e - b) * p >= MIN_GAP) hidden += (e - b) * p;
      else for (let k = b; k < e; k++) show[k] = true;
      b = Math.max(e, b + 1);
    }
    if (hidden <= most) continue;
    most = hidden;
    best = new Array<boolean>(cols).fill(true);
    for (let c = 0; c < blocks * p; c++) best[mod(c + o)] = show[Math.floor(c / p)];
  }
  return best;
}

/** 접을 것이 없으면 null (그대로 모두 그린다) */
export function foldAround({ layout, cols, colGap, keep, even, colors }: FoldInput): ChartLayout | null {
  const W = cols * colGap;
  const mod = (c: number) => ((c % cols) + cols) % cols;
  // 이음선은 칸 경계에 딱 놓이므로 부동소수 오차를 조금 봐 준다
  const colOf = (x: number) => Math.min(cols - 1, Math.max(0, Math.floor((W - x) / colGap + 1e-6)));

  const vis = new Array<boolean>(cols).fill(false);
  // 1) 단마다 시작 자리 양옆
  for (const round of layout.rounds) {
    const h = round.seamHandle;
    if (!h) continue;
    const first = h.from - 1;
    for (let i = 0; i < keep; i++) {
      vis[mod(first + i)] = true;
      vis[mod(first - 1 - i)] = true;
    }
  }
  // 2) 그 단에서 흔치 않은 코(다른 기호 · 칠한 색 · 한 칸에 두 코 이상)가 있는 칸
  for (const round of layout.rounds) {
    const byCol = new Map<number, string[]>();
    for (const st of round.stitches) {
      const c = colOf(st.x);
      const list = byCol.get(c) ?? [];
      list.push(sigOf(st, colors));
      byCol.set(c, list);
    }
    const count = new Map<string, number>();
    for (const list of byCol.values()) {
      const k = list.join('/');
      count.set(k, (count.get(k) ?? 0) + 1);
    }
    let common = '';
    let best = 0;
    for (const [k, n] of count) if (n > best) [common, best] = [k, n];
    for (let c = 0; c < cols; c++) {
      const list = byCol.get(c);
      if (!list || list.join('/') !== common) vis[c] = true;
    }
  }

  // 2-1) 세트로 되풀이되는 무늬면 세트 단위로 접는 쪽이 더 많이 접히는지 본다
  const shut = (v: boolean[]) => {
    const from = v.indexOf(true);
    let n = 0;
    let run = 0;
    for (let t = 0; from >= 0 && t <= cols; t++) {
      if (t < cols && !v[mod(from + t)]) run++;
      else {
        if (run >= MIN_GAP) n += run;
        run = 0;
      }
    }
    return n;
  };
  const bySet = even && visibleBySet(layout.rounds, cols, colOf, (c) => W - c * colGap, colGap, keep, colors);
  if (bySet && shut(bySet) > shut(vis)) bySet.forEach((v, c) => (vis[c] = v));

  // 3) 접힌 칸 묶음 (원통이라 양 끝을 잇는다). 짧은 묶음은 다시 보인다
  const runs: { from: number; len: number }[] = [];
  if (vis.every((v) => !v)) return null;
  let start = 0;
  while (!vis[start]) start++;
  for (let t = 0; t < cols; t++) {
    const c = mod(start + t);
    if (vis[c]) continue;
    const last = runs[runs.length - 1];
    if (last && mod(last.from + last.len) === c) last.len++;
    else runs.push({ from: c, len: 1 });
  }
  for (const r of runs) if (r.len < MIN_GAP) for (let i = 0; i < r.len; i++) vis[mod(r.from + i)] = true;
  const gapsRuns = runs.filter((r) => r.len >= MIN_GAP);
  if (!gapsRuns.length) return null;

  // 4) 오른쪽 끝부터 왼쪽으로 늘어놓기: 1코째를 감싸는 생략이 있으면 그 상자가 오른쪽 끝
  const gapW = Math.round(colGap * 2.6);
  const wrap = gapsRuns.find((r) => r.from + r.len > cols || r.from === 0);
  const gapAt = new Map<number, (typeof gapsRuns)[number]>();
  for (const r of gapsRuns) if (r !== wrap) gapAt.set(r.from, r);
  const order: ({ col: number } | { gap: number })[] = [];
  if (wrap) order.push({ gap: wrap.len });
  for (let c = 0; c < cols; c++) {
    if (vis[c]) order.push({ col: c });
    else if (gapAt.has(c)) order.push({ gap: gapAt.get(c)!.len });
  }
  const total = order.reduce((w, it) => w + ('col' in it ? colGap : gapW), 0);
  const edges = new Array<number>(cols).fill(NaN);
  const gaps: FoldGap[] = [];
  let right = total;
  for (const it of order) {
    if ('col' in it) {
      edges[it.col] = right;
      right -= colGap;
    } else {
      gaps.push({ x: right - gapW, w: gapW, count: it.gap });
      right -= gapW;
    }
  }

  /** 원래 x → 접은 그림 x (접힌 칸이면 null). 오른쪽 끝 바깥(기둥 · 단 번호)은 끝에 붙여 옮긴다 */
  const rightOut = vis[0] ? edges[0] : total;
  const mapX = (x: number): number | null => {
    if (x >= W) return rightOut + (x - W);
    if (x < 0) return x;
    const c = colOf(x);
    if (!vis[c]) return null;
    return edges[c] - (W - c * colGap - x);
  };
  const must = (x: number) => mapX(x) ?? x;

  const pad = 70;
  const [, vy, vw, vh] = layout.viewBox;
  const extra = vw - (W + pad * 2);
  const rounds = layout.rounds.map((round) => {
    const yTop = round.label.y;
    const guideY = /,(-?[\d.]+) L/.exec(round.guide)?.[1] ?? String(yTop);
    return {
      ...round,
      stitches: round.stitches.flatMap((st) => {
        const x = mapX(st.x);
        return x == null ? [] : [{ ...st, x }];
      }),
      turning: round.turning.map((c) => ({ ...c, x: must(c.x) })),
      ...(round.moves ? { moves: round.moves.flatMap((c) => { const x = mapX(c.x); return x == null ? [] : [{ ...c, x }]; }) } : {}),
      slip: round.slip ? { ...round.slip, x: must(round.slip.x) } : null,
      inserts: round.inserts.flatMap((ins) => {
        const x = mapX(ins.x);
        return x == null ? [] : [{ ...ins, x }];
      }),
      label: { ...round.label, x: must(round.label.x) },
      guide: `M${-4},${guideY} L${(total + 4).toFixed(1)},${guideY}`,
      ...(round.seamHandle ? { seamHandle: { ...round.seamHandle, x: must(round.seamHandle.x) } } : {}),
    };
  });

  const bands = rounds.map((round) => {
    const h = round.seamHandle;
    return h ? { y0: h.y0, y1: h.y1 } : { y0: round.label.y - 12, y1: round.label.y + 4 };
  });
  if (layout.foundation.length) bands.push({ y0: -7, y1: 7 });

  const newRoundM = /^M0,(-?[\d.]+) H[\d.]+ V(-?[\d.]+) H0 Z$/.exec(layout.newRound.path);
  return {
    ...layout,
    viewBox: [-pad, vy, total + pad * 2 + extra, vh],
    foundation: layout.foundation.flatMap((c) => {
      const x = mapX(c.x);
      return x == null ? [] : [{ ...c, x }];
    }),
    rounds,
    ...(layout.sets ? { sets: layout.sets.map((b) => ({ ...b, w: total, labelX: must(b.labelX) })) } : {}),
    seam: layout.seam
      ? {
          points: layout.seam.points
            .split(' ')
            .map((pt) => {
              const [x, y] = pt.split(',').map(Number);
              return `${must(x).toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' '),
        }
      : null,
    newRound: {
      path: newRoundM ? `M0,${newRoundM[1]} H${total} V${newRoundM[2]} H0 Z` : layout.newRound.path,
      x: total / 2,
      y: layout.newRound.y,
    },
    around: layout.around ? { ...layout.around, edges } : undefined,
    fold: { gaps, bands },
  };
}
