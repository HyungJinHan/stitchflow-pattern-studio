// 둥근 사각형 "트랙" — 원·타원(스타디움)·사각 도안의 공통 기하
//
// 기준 트랙 T0 위의 매개변수 u ∈ [0, 1) 와 바깥쪽 거리 d 로 점을 구한다.
//   point(u, d) = T0(u) + d · normal(u)
// 같은 u 는 모든 단에서 법선 방향으로 정렬되므로, 이전 단 코 위에 다음 단 코가 정확히 올라간다.
// 진행 방향은 화면 기준 반시계 방향(오른손 원형뜨기의 겉면 진행 방향)이다.

export interface Point {
  x: number;
  y: number;
}

export interface TrackPoint extends Point {
  /** 바깥쪽 단위 법선 */
  nx: number;
  ny: number;
}

type Segment =
  | { kind: 'line'; x0: number; y0: number; x1: number; y1: number; nx: number; ny: number; len: number }
  | { kind: 'arc'; cx: number; cy: number; r: number; a0: number; a1: number; len: number };

export type SeamPosition = 'topCenter' | 'topRight' | 'bottomRight';

export class RoundedRectTrack implements Track {
  private segs: Segment[] = [];
  readonly perimeter: number;
  private readonly s0: number;

  constructor(
    readonly hw: number,
    readonly hh: number,
    readonly rho: number,
    seam: SeamPosition = 'topCenter',
    /** 타원: u 를 기준 트랙이 아니라 거리 d 의 실제 둘레로 나눈다 — 바깥 단에서 곧은 쪽에만 코가 몰리지 않게 */
    private readonly even = false,
  ) {
    const sx = hw - rho;
    const sy = hh - rho;
    const PI = Math.PI;
    const raw: Segment[] = [
      line(0, -hh, -sx, -hh, 0, -1),
      arc(-sx, -sy, rho, -PI / 2, -PI),
      line(-hw, -sy, -hw, sy, -1, 0),
      arc(-sx, sy, rho, -PI, -1.5 * PI),
      line(-sx, hh, sx, hh, 0, 1),
      arc(sx, sy, rho, PI / 2, 0),
      line(hw, sy, hw, -sy, 1, 0),
      arc(sx, -sy, rho, 0, -PI / 2),
      line(sx, -hh, 0, -hh, 0, -1),
    ];
    this.segs = raw.filter((s) => s.len > 1e-6);
    this.perimeter = this.segs.reduce((n, s) => n + s.len, 0);
    // 오른쪽 아래(아래 직선이 끝나고 오른쪽 곡선이 시작하는 곳)는 다리 잇기의 이음 자리
    this.s0 = seam === 'topRight' ? this.perimeter - sx : seam === 'bottomRight' ? 3 * sx + PI * rho + 2 * sy : 0;
  }

  /** 거리 d 만큼 바깥쪽 평행 곡선의 둘레 */
  perimeterAt(d: number): number {
    return this.perimeter + 2 * Math.PI * d;
  }

  /** 거리 d 에서 구간마다의 길이 (곧은 쪽은 그대로, 둥근 쪽만 길어진다) */
  private lens(d: number): number[] {
    return this.segs.map((g) => (g.kind === 'arc' ? (g.len * Math.max(0.01, g.r + d)) / g.r : g.len));
  }

  /** 거리 d0 에서의 u 를, 같은 방향(법선)을 가리키는 거리 d1 의 u 로 바꾼다 */
  convert(u: number, d0: number, d1: number): number {
    if (!this.even) return u;
    const turn = Math.floor(u);
    const f = u - turn;
    if (f < 1e-9 || f > 1 - 1e-9) return u;
    const from = this.lens(d0);
    const to = this.lens(d1);
    const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);
    // 이음선(오른쪽 위)은 마지막 곧은 구간의 시작 — 어느 거리에서나 같은 방향이다
    const last = this.segs[this.segs.length - 1].len;
    const [p0, p1] = [sum(from), sum(to)];
    let s = (p0 - last + f * p0) % p0;
    let acc = 0;
    for (let i = 0; i < from.length; i++) {
      if (s <= from[i] + 1e-9) {
        const v = (acc + (s / from[i]) * to[i] - (p1 - last)) / p1;
        return turn + (((v % 1) + 1) % 1);
      }
      s -= from[i];
      acc += to[i];
    }
    return u;
  }

  at(u: number, d = 0): TrackPoint {
    if (this.even) return this.base(this.convert(u, d, 0), d);
    return this.base(u, d);
  }

  private base(u: number, d: number): TrackPoint {
    const P = this.perimeter;
    let s = (((this.s0 + u * P) % P) + P) % P;
    for (const seg of this.segs) {
      if (s <= seg.len + 1e-9) {
        const t = seg.len === 0 ? 0 : s / seg.len;
        if (seg.kind === 'line') {
          const x = seg.x0 + (seg.x1 - seg.x0) * t;
          const y = seg.y0 + (seg.y1 - seg.y0) * t;
          return { x: x + seg.nx * d, y: y + seg.ny * d, nx: seg.nx, ny: seg.ny };
        }
        const a = seg.a0 + (seg.a1 - seg.a0) * t;
        const nx = Math.cos(a);
        const ny = Math.sin(a);
        return { x: seg.cx + nx * (seg.r + d), y: seg.cy + ny * (seg.r + d), nx, ny };
      }
      s -= seg.len;
    }
    return this.base(0, d);
  }

  /** 거리 d 의 닫힌 경로 (가이드 선) */
  path(d: number, samples = 160): string {
    const pts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const p = this.at(i / samples, d);
      pts.push(`${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    return pts.join(' ') + ' Z';
  }
}

function line(x0: number, y0: number, x1: number, y1: number, nx: number, ny: number): Segment {
  return { kind: 'line', x0, y0, x1, y1, nx, ny, len: Math.hypot(x1 - x0, y1 - y0) };
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number): Segment {
  return { kind: 'arc', cx, cy, r, a0, a1, len: Math.abs(a1 - a0) * r };
}

/** 바깥 법선 (nx, ny) 을 향하도록 기호를 돌리는 각도 (도). 기호의 '위'는 로컬 -y. */
export function rotationFor(nx: number, ny: number): number {
  return (Math.atan2(ny, nx) * 180) / Math.PI + 90;
}

/** 모든 트랙 공통 인터페이스 */
export interface Track {
  readonly hw: number;
  readonly hh: number;
  perimeterAt(d: number): number;
  at(u: number, d?: number): TrackPoint;
  /** 거리 d0 의 u → 같은 방향의 거리 d1 의 u (타원에서만 달라진다) */
  convert(u: number, d0: number, d1: number): number;
  path(d: number): string;
}

/**
 * 사각 모티브용 트랙: 중심에서 닮은꼴로 커지는 정사각형.
 * 오프셋 곡선은 모서리가 점점 둥글어지므로, 사각은 비례 확대로 모서리를 유지한다.
 */
export class ScaledSquareTrack implements Track {
  /** offset=0: 12시에서 시작, offset=-1/8: 오른쪽 위 모서리에서 시작 (모서리 사슬 공간이 꼭짓점에 오도록) */
  constructor(
    readonly s0: number,
    private readonly offset = -1 / 8,
  ) {}

  get hw() {
    return this.s0;
  }
  get hh() {
    return this.s0;
  }

  perimeterAt(d: number): number {
    return 8 * (this.s0 + d);
  }

  convert(u: number): number {
    return u;
  }

  at(u: number, d = 0): TrackPoint {
    const s = this.s0;
    const v = u + this.offset;
    const t = (((v % 1) + 1) % 1) * 8; // 0..8, 한 변 = 2
    // 12시에서 시작해 반시계 방향: 윗변(←) 좌변(↓) 아랫변(→) 우변(↑) 윗변(←)
    let x: number;
    let y: number;
    let nx: number;
    let ny: number;
    if (t < 1) [x, y, nx, ny] = [-t * s, -s, 0, -1];
    else if (t < 3) [x, y, nx, ny] = [-s, -s + (t - 1) * s, -1, 0];
    else if (t < 5) [x, y, nx, ny] = [-s + (t - 3) * s, s, 0, 1];
    else if (t < 7) [x, y, nx, ny] = [s, s - (t - 5) * s, 1, 0];
    else [x, y, nx, ny] = [s - (t - 7) * s, -s, 0, -1];

    // 모서리 근처에서는 기호 방향을 대각선 쪽으로 부드럽게 돌린다
    const corner = Math.min(Math.abs(Math.abs(x) - s), Math.abs(Math.abs(y) - s)) / s;
    if (corner < 0.25 && Math.abs(Math.abs(x) - s) + Math.abs(Math.abs(y) - s) < 0.5 * s) {
      const w = 0.5 * (1 - corner / 0.25);
      const dx = Math.sign(x) / Math.SQRT2;
      const dy = Math.sign(y) / Math.SQRT2;
      const bx = nx * (1 - w) + dx * w;
      const by = ny * (1 - w) + dy * w;
      const len = Math.hypot(bx, by) || 1;
      nx = bx / len;
      ny = by / len;
    }
    const k = (s + d) / s;
    return { x: x * k, y: y * k, nx, ny };
  }

  path(d: number): string {
    const q = this.s0 + d;
    return `M${q},${-q} L${-q},${-q} L${-q},${q} L${q},${q} L${q},${-q} Z`;
  }
}
