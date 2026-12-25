import { customOf, isCustom } from '@/lib/crochet/custom';
import type { CustomPart, CustomSymbol, LoopMod, StitchId } from '@/lib/crochet/types';

interface Props {
  sym: StitchId;
  /** 기호 세로 길이 (아래 = 떠 들어가는 자리, 위 = 코 머리) */
  h?: number;
  /** 늘리기/줄이기 벌어짐 폭 */
  spread?: number;
  color?: string;
  loop?: LoopMod;
  /** 기둥포함 단의 첫 코: 이 수만큼 사슬을 세로로 쌓아 그린다 (문의 #75) */
  standing?: number;
  /** 선 굵기 배율 — 내 기호처럼 바깥에서 늘려 그릴 때 그만큼 줄여 앱 기호와 같은 굵기로 보이게 한다 */
  ws?: number;
  /** 기둥이 든 내 기호: 기둥 사슬을 세울 자리 · 각도 (도식 좌표, 이 코 기준) */
  post?: { x: number; y: number; rot: number };
}

const SW = 1.7;

/** JIS/한국식 코바늘 기호. 로컬 좌표계에서 위쪽(-y)이 코 머리 방향. */
export function StitchGlyph({ sym, h = 18, spread = 12, color = 'currentColor', loop, standing, ws = 1, post }: Props) {
  const top = -h / 2;
  const base = h / 2;
  if (standing) {
    // 기둥 사슬: 코 높이 안에 사슬(○)을 세로로 쌓는다 — 아래가 떠 들어가는 자리
    const step = h / standing;
    const ry = Math.min(5.4, step / 2);
    return (
      <g>
        {Array.from({ length: standing }, (_, i) => (
          <ellipse key={i} cx={0} cy={base - step * (i + 0.5)} rx={3.2} ry={ry} fill="none" stroke={color} strokeWidth={1.5 * ws} />
        ))}
      </g>
    );
  }
  if (isCustom(sym)) return <CustomGlyph symbol={customOf(sym)} h={h} color={color} ws={ws} post={post} />;
  const sp = spread / 2;
  const line = (x1: number, y1: number, x2: number, y2: number, k?: string | number) => (
    <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />
  );
  /** 기둥 위 가로 막대 */
  const bar = (cx: number, cy: number, w: number, k?: string | number) => line(cx - w / 2, cy, cx + w / 2, cy, k);
  /** 기둥 중간의 사선 (한길=1개, 두길=2개) */
  const slashes = (x1: number, y1: number, x2: number, y2: number, n: number, k: string) =>
    Array.from({ length: n }, (_, i) => {
      const t = n === 1 ? 0.5 : 0.38 + i * 0.24;
      const mx = x1 + (x2 - x1) * t;
      const my = y1 + (y2 - y1) * t;
      return line(mx - 3.2, my + 2, mx + 3.2, my - 2, `${k}${i}`);
    });

  /** 구슬뜨기 · 팝콘뜨기: 아래 한 점에서 n 줄이 부풀었다가 위에서 모인다 (긴뜨기=사선 없음, 한길=사선 1개) */
  const cluster = (n: number, dc: boolean, pop: boolean) => {
    const w = Math.min(7, 3 + n * 0.9);
    const out: React.ReactNode[] = [];
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; // -1 … 1
      const cx = t * w * 1.25;
      out.push(
        <path key={`p${i}`} d={`M0,${base} Q${cx},0 0,${top + 3}`} fill="none" stroke={color} strokeWidth={1.3 * ws} strokeLinecap="round" />,
      );
      if (dc) {
        const mx = cx * 0.5;
        out.push(<line key={`s${i}`} x1={mx - 2.4} y1={1.6} x2={mx + 2.4} y2={-1.6} stroke={color} strokeWidth={1.2 * ws} strokeLinecap="round" />);
      }
    }
    // 팝콘: 머리를 작은 고리로 닫는다 / 구슬: 머리에 가로 막대
    out.push(
      pop ? (
        <ellipse key="cap" cx={0} cy={top + 1.5} rx={w * 0.9} ry={2.2} fill="none" stroke={color} strokeWidth={1.3 * ws} />
      ) : (
        bar(0, top + 2, 8, 'cap')
      ),
    );
    return out;
  };

  /** 부채꼴: 아래 한 점에서 n 줄의 한길긴뜨기가 벌어진다 (arc = 위를 원호로 잇기) */
  /** 부채꼴 (midChain: 가운데 줄기 자리에 사슬 ○ — 사슬 조개뜨기) */
  const fan = (n: number, arc: boolean, midChain = false) => {
    const out: React.ReactNode[] = [];
    const R = h;
    const half = Math.min(Math.PI / 2.4, (n - 1) * 0.2);
    for (let i = 0; i < n; i++) {
      if (midChain && i === (n - 1) / 2) {
        out.push(<ellipse key="mid" cx={0} cy={base - R + 2} rx={3.4} ry={2.2} fill="none" stroke={color} strokeWidth={1.3 * ws} />);
        continue;
      }
      const a = -Math.PI / 2 + (n === 1 ? 0 : -half + (2 * half * i) / (n - 1));
      const x2 = Math.cos(a) * R;
      const y2 = base + Math.sin(a) * R;
      out.push(line(0, base, x2, y2, `f${i}`));
      out.push(...slashes(0, base, x2, y2, 1, `fs${i}`));
      if (!arc) {
        const nx = -Math.sin(a);
        const ny = Math.cos(a);
        out.push(line(x2 - nx * 2.6, y2 - ny * 2.6, x2 + nx * 2.6, y2 + ny * 2.6, `fb${i}`));
      }
    }
    if (arc) {
      const a0 = -Math.PI / 2 - half - 0.12;
      const a1 = -Math.PI / 2 + half + 0.12;
      out.push(
        <path
          key="arc"
          d={`M${Math.cos(a0) * R},${base + Math.sin(a0) * R} A${R},${R} 0 0 1 ${Math.cos(a1) * R},${base + Math.sin(a1) * R}`}
          fill="none"
          stroke={color}
          strokeWidth={SW * ws}
          strokeLinecap="round"
        />,
      );
    }
    return out;
  };

  /** 피코: 사슬 3코를 고리로 (위에 둥글게 세 개) + 아래 줄기 */
  const picot = (dot: boolean) => {
    const r = Math.min(7, h / 3);
    const cy = top + r + 1;
    const out: React.ReactNode[] = [];
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + ((i - 1) * 2 * Math.PI) / 3.4;
      const ex = Math.cos(a) * r * 0.62;
      const ey = cy + Math.sin(a) * r * 0.62;
      out.push(
        <ellipse
          key={`c${i}`}
          cx={ex}
          cy={ey}
          rx={r * 0.5}
          ry={r * 0.34}
          transform={`rotate(${(a * 180) / Math.PI + 90} ${ex} ${ey})`}
          fill="none"
          stroke={color}
          strokeWidth={1.3 * ws}
        />,
      );
    }
    out.push(line(0, cy + r * 0.6, 0, base - (dot ? 2 : 0), 'stem'));
    if (dot) out.push(<ellipse key="dot" cx={0} cy={base - 1} rx={2.6} ry={2} fill={color} />);
    return out;
  };

  let body: React.ReactNode;
  switch (sym) {
    case 'ch':
      body = <ellipse rx={5.4} ry={3.2} fill="none" stroke={color} strokeWidth={1.5 * ws} />;
      break;
    case 'sl':
      body = <ellipse rx={3.2} ry={2.4} fill={color} />;
      break;
    case 'sc':
      body = [line(-4.2, -4.2, 4.2, 4.2, 'a'), line(4.2, -4.2, -4.2, 4.2, 'b')];
      break;
    case 'hdc':
      body = [line(0, base, 0, top, 'a'), bar(0, top, 10, 'b')];
      break;
    case 'dc':
      body = [line(0, base, 0, top, 'a'), bar(0, top, 10, 'b'), ...slashes(0, base, 0, top, 1, 's')];
      break;
    case 'tr':
      body = [line(0, base, 0, top, 'a'), bar(0, top, 10, 'b'), ...slashes(0, base, 0, top, 2, 's')];
      break;
    case 'dtr':
      body = [line(0, base, 0, top, 'a'), bar(0, top, 10, 'b'), ...slashes(0, base, 0, top, 3, 's')];
      break;
    case 'sc_blo':
    case 'sc_flo':
      // 이랑뜨기 (12-21 형진님 기호표): × 아래(뒷이랑) · 위(앞이랑)에 곧은 선
      body = [
        line(-4.2, -4.2, 4.2, 4.2, 'a'),
        line(4.2, -4.2, -4.2, 4.2, 'b'),
        sym === 'sc_blo' ? line(-4.6, 6.4, 4.6, 6.4, 'u') : line(-4.6, -6.4, 4.6, -6.4, 'u'),
      ];
      break;
    case 'sc_twist':
      // 바늘 돌려 짧은뜨기: × 위에 작은 고리
      body = [
        line(-4.2, -2.2, 4.2, 6.2, 'a'),
        line(4.2, -2.2, -4.2, 6.2, 'b'),
        <path key="t" d="M0,-2.2 C-3.4,-5 -1.8,-8.6 0,-8.2 C1.8,-8.6 3.4,-5 0,-2.2" fill="none" stroke={color} strokeWidth={1.4 * ws} strokeLinecap="round" />,
      ];
      break;
    case 'sc_loop':
      // 짧은 링뜨기: × 를 아래에서 감싸는 U 고리
      body = [
        line(-3.6, -3.6, 3.6, 3.6, 'a'),
        line(3.6, -3.6, -3.6, 3.6, 'b'),
        <path key="u" d="M-6.5,-6 V1 A6.5,6.5 0 0 0 6.5,1 V-6" fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />,
      ];
      break;
    case 'fpsc':
    case 'bpsc': {
      // 짧은뜨기(×) + 아래 갈고리 (걸어뜨기와 같은 모양)
      const k = sym === 'fpsc' ? -1 : 1;
      const cy = base - 12;
      body = [
        line(-4.2, cy - 4.2, 4.2, cy + 4.2, 'a'),
        line(4.2, cy - 4.2, -4.2, cy + 4.2, 'b'),
        line(0, base - 7.5, 0, cy + 2.2, 'c'),
        <path key="h" d={`M0,${base - 7.5} c${-5 * k},0 ${-5 * k},7.5 ${k},7.5`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />,
      ];
      break;
    }
    case 'fptr':
    case 'bptr': {
      const k = sym === 'fptr' ? -1 : 1;
      body = [
        line(0, base - 7.5, 0, top, 'a'),
        bar(0, top, 10, 'b'),
        ...slashes(0, base - 7.5, 0, top, 2, 's'),
        <path key="h" d={`M0,${base - 7.5} c${-5 * k},0 ${-5 * k},7.5 ${k},7.5`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />,
      ];
      break;
    }
    case 'inc':
      // 상단 가로선 없는 순수 ∨
      body = (
        <polyline points={`${-sp},${top} 0,${base} ${sp},${top}`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" strokeLinejoin="round" />
      );
      break;
    case 'inc3':
      body = [line(0, base, -sp, top, 'a'), line(0, base, 0, top, 'b'), line(0, base, sp, top, 'c')];
      break;
    case 'dec':
      body = (
        <polyline points={`${-sp},${base} 0,${top} ${sp},${base}`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" strokeLinejoin="round" />
      );
      break;
    case 'hdc_inc':
    case 'dc_inc':
      body = [
        line(0, base, -sp, top, 'a'),
        line(0, base, sp, top, 'b'),
        bar(-sp, top, 7, 'c'),
        bar(sp, top, 7, 'd'),
        ...(sym === 'dc_inc' ? [...slashes(0, base, -sp, top, 1, 'l'), ...slashes(0, base, sp, top, 1, 'r')] : []),
      ];
      break;
    case 'sc3tog':
      // 줄이기(∧)에 가운데 다리 하나 더 — 3자리에서 모아 1코
      body = [line(-sp, base, 0, top, 'a'), line(0, base, 0, top, 'b'), line(sp, base, 0, top, 'c')];
      break;
    case 'hdc_dec':
    case 'dc_dec':
      body = [
        line(-sp, base, 0, top, 'a'),
        line(sp, base, 0, top, 'b'),
        bar(0, top, 10, 'c'),
        ...(sym === 'dc_dec' ? [...slashes(-sp, base, 0, top, 1, 'l'), ...slashes(sp, base, 0, top, 1, 'r')] : []),
      ];
      break;
    case 'dc_inc3':
      body = [
        line(0, base, -sp, top, 'a'),
        line(0, base, 0, top, 'b'),
        line(0, base, sp, top, 'c'),
        bar(-sp, top, 6, 'd'),
        bar(0, top, 6, 'e'),
        bar(sp, top, 6, 'f'),
        ...slashes(0, base, -sp, top, 1, 'l'),
        ...slashes(0, base, 0, top, 1, 'm'),
        ...slashes(0, base, sp, top, 1, 'r'),
      ];
      break;
    case 'dc3tog':
      body = [
        line(-sp, base, 0, top, 'a'),
        line(0, base, 0, top, 'b'),
        line(sp, base, 0, top, 'c'),
        bar(0, top, 10, 'd'),
        ...slashes(-sp, base, 0, top, 1, 'l'),
        ...slashes(0, base, 0, top, 1, 'm'),
        ...slashes(sp, base, 0, top, 1, 'r'),
      ];
      break;
    case 'tr2tog':
    case 'tr3tog':
    case 'dc4tog': {
      // 모아뜨기 (기호표 2차): 다리마다 두길=가로선 2개 · 한길=1개, 위에서 모아 막대
      const xs = sym === 'tr2tog' ? [-sp, sp] : sym === 'tr3tog' ? [-sp, 0, sp] : [-sp * 1.6, -sp * 0.55, sp * 0.55, sp * 1.6];
      const n = sym === 'dc4tog' ? 1 : 2;
      body = [
        ...xs.map((x, i) => line(x, base, 0, top, `l${i}`)),
        bar(0, top, 10, 'c'),
        ...xs.flatMap((x, i) => slashes(x, base, 0, top, n, `s${i}`)),
      ];
      break;
    }
    case 'tr_inc':
    case 'tr_inc3': {
      // 두길 늘려뜨기: 한 자리에서 벌어지는 다리마다 가로선 2개
      const xs = sym === 'tr_inc' ? [-sp, sp] : [-sp, 0, sp];
      body = [
        ...xs.map((x, i) => line(0, base, x, top, `l${i}`)),
        ...xs.map((x, i) => bar(x, top, sym === 'tr_inc' ? 7 : 6, `b${i}`)),
        ...xs.flatMap((x, i) => slashes(0, base, x, top, 2, `s${i}`)),
      ];
      break;
    }
    case 'dc_blo':
      // 한길 이랑뜨기 (기호표): 한길긴뜨기 아래에 곧은 선 (이랑 짧은뜨기와 같은 표시)
      body = [line(0, base, 0, top, 'a'), bar(0, top, 10, 'b'), ...slashes(0, base, 0, top, 1, 's'), line(-4.6, base + 2.6, 4.6, base + 2.6, 'u')];
      break;
    case 'bouillon': {
      // 감아뜨기: 줄기에 실을 여러 번 감은 긴 고리 (기호표처럼 줄기 가운데를 감싼 타원)
      const my = (base + top) / 2;
      const ry = Math.max(4, (base - top) * 0.3);
      body = [
        line(0, base, 0, top, 'a'),
        bar(0, top, 10, 'b'),
        <ellipse key="coil" cx={0} cy={my} rx={3.4} ry={ry} fill="none" stroke={color} strokeWidth={SW * ws} />,
      ];
      break;
    }
    case 'rsc':
      // 짧은뜨기 위에 물결 — 반대 방향(왼쪽 → 오른쪽)으로 뜬다
      body = [
        line(-4.2, -2.2, 4.2, 6.2, 'a'),
        line(4.2, -2.2, -4.2, 6.2, 'b'),
        <path key="w" d="M-5,-5.5 q2.5,-3 5,0 t5,0" fill="none" stroke={color} strokeWidth={1.4 * ws} strokeLinecap="round" />,
      ];
      break;
    case 'fpdc':
    case 'bpdc': {
      // 한길긴뜨기 + 기둥 아래 1/3 이 반원 갈고리 (국내 도안 기준: 앞걸어 = «5» 처럼 오른쪽으로 불룩, 뒤걸어 = «C» 처럼 왼쪽으로 불룩)
      // 갈고리 끝은 앞걸어 = 왼쪽, 뒤걸어 = 오른쪽 (문의 #75 방향 그대로)
      const k = sym === 'fpdc' ? -1 : 1;
      body = [
        line(0, base - 7.5, 0, top, 'a'),
        bar(0, top, 10, 'b'),
        ...slashes(0, base - 7.5, 0, top, 1, 's'),
        <path key="h" d={`M0,${base - 7.5} c${-5 * k},0 ${-5 * k},7.5 ${k},7.5`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />,
      ];
      break;
    }
    case 'fpdc_inc':
    case 'bpdc_inc': {
      // 한길긴뜨기 늘리기(V) 두 다리 + 모이는 곳 아래 반원 갈고리 하나 — 한 자리의 기둥을 감아 2코 (문의 #75)
      const k = sym === 'fpdc_inc' ? -1 : 1;
      const b0 = base - 6;
      body = [
        line(0, b0, -sp, top, 'a'),
        line(0, b0, sp, top, 'b'),
        bar(-sp, top, 7, 'c'),
        bar(sp, top, 7, 'd'),
        ...slashes(0, b0, -sp, top, 1, 'l'),
        ...slashes(0, b0, sp, top, 1, 'r'),
        <path key="h" d={`M0,${b0} c${-4.5 * k},0 ${-4.5 * k},6 ${k},6`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />,
      ];
      break;
    }
    case 'fpdc_x':
    case 'bpdc_x': {
      // X자뜨기 두 다리 + 다리 아래마다 작은 반원 갈고리 — 두 코 모두 기둥을 감아 뜬다
      const k = sym === 'fpdc_x' ? -1 : 1;
      const b0 = base - 5.5;
      const hook = (x: number, key: string) => (
        <path key={key} d={`M${x},${b0} c${-4 * k},0 ${-4 * k},5.5 ${k},5.5`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />
      );
      body = [
        line(-sp, b0, sp, top, 'a'),
        line(sp, b0, -sp, top, 'b'),
        bar(-sp, top, 6, 'c'),
        bar(sp, top, 6, 'd'),
        ...slashes(-sp, b0, sp, top, 1, 'l'),
        ...slashes(sp, b0, -sp, top, 1, 'r'),
        hook(-sp, 'hl'),
        hook(sp, 'hr'),
      ];
      break;
    }
    case 'hdc_inc3':
      body = [line(0, base, -sp, top, 'a'), line(0, base, 0, top, 'b'), line(0, base, sp, top, 'c'), bar(-sp, top, 6, 'd'), bar(0, top, 6, 'e'), bar(sp, top, 6, 'f')];
      break;
    case 'hdc3tog':
      body = [line(-sp, base, 0, top, 'a'), line(0, base, 0, top, 'b'), line(sp, base, 0, top, 'c'), bar(0, top, 10, 'd')];
      break;
    case 'hdc_x':
      body = [line(-sp, base, sp, top, 'a'), line(sp, base, -sp, top, 'b'), bar(-sp, top, 6, 'c'), bar(sp, top, 6, 'd')];
      break;
    case 'fphdc':
    case 'bphdc': {
      // 긴뜨기 + 아래 반원 갈고리 (한길 걸어뜨기와 같은 방향)
      const k = sym === 'fphdc' ? -1 : 1;
      body = [
        line(0, base - 7.5, 0, top, 'a'),
        bar(0, top, 10, 'b'),
        <path key="h" d={`M0,${base - 7.5} c${-5 * k},0 ${-5 * k},7.5 ${k},7.5`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />,
      ];
      break;
    }
    case 'hdc_bob2':
      body = cluster(2, false, false);
      break;
    case 'sknot': {
      // 칠보뜨기: 길게 뺀 고리(위가 뾰족한 물방울) + 위의 매듭
      const r = 4.2;
      body = [
        <path key="l" d={`M0,${top + 5} C${-r * 1.6},${top + h * 0.45} ${-r},${base} 0,${base} C${r},${base} ${r * 1.6},${top + h * 0.45} 0,${top + 5}`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinejoin="round" />,
        <circle key="k" cx={0} cy={top + 2.6} r={2.4} fill="none" stroke={color} strokeWidth={1.4 * ws} />,
      ];
      break;
    }
    case 'tr_ry': {
      // 역Y뜨기: 위는 한 줄기(막대), 가운데서 두 다리로 갈라져 아래 두 자리에
      const mid = top + h * 0.45;
      body = [
        line(0, top, 0, mid, 'a'),
        bar(0, top, 10, 'b'),
        ...slashes(0, mid, 0, top, 1, 's'),
        line(0, mid, -sp, base, 'l'),
        line(0, mid, sp, base, 'r'),
        // 두 다리를 잇는 가로선 (기호표처럼 «A» 모양)
        line(-sp * 0.55, mid + (base - mid) * 0.55, sp * 0.55, mid + (base - mid) * 0.55, 'x'),
      ];
      break;
    }
    case 'fptr2tog': {
      // 두길긴뜨기 앞걸어 2코 모아뜨기: 두 다리 아래마다 갈고리, 위에서 모아 막대
      const b0 = base - 5.5;
      const hook = (x: number, key: string) => (
        <path key={key} d={`M${x},${b0} c4,0 4,5.5 -1,5.5`} fill="none" stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />
      );
      body = [
        line(-sp, b0, 0, top, 'a'),
        line(sp, b0, 0, top, 'b'),
        bar(0, top, 10, 'c'),
        // 두길 = 가로선 2개 — 두 다리를 가로질러 (기호표처럼 사다리 모양)
        ...[0.3, 0.52].map((t, i) => {
          const y = b0 + (top - b0) * t;
          const x = sp * (1 - t);
          return line(-x - 1.6, y, x + 1.6, y, `x${i}`);
        }),
        hook(-sp, 'hl'),
        hook(sp, 'hr'),
      ];
      break;
    }
    case 'hdc_bob3':
      body = cluster(3, false, false);
      break;
    case 'hdc_bob4':
      body = cluster(4, false, false);
      break;
    case 'dc_bob3':
      body = cluster(3, true, false);
      break;
    case 'dc_bob4':
      body = cluster(4, true, false);
      break;
    case 'dc_bob5':
      body = cluster(5, true, false);
      break;
    case 'hdc_pop4':
      body = cluster(4, false, true);
      break;
    case 'hdc_pop5':
      body = cluster(5, false, true);
      break;
    case 'dc_pop4':
      body = cluster(4, true, true);
      break;
    case 'dc_pop5':
      body = cluster(5, true, true);
      break;
    case 'sk':
      // 도안에서는 빈 자리 — 편집할 수 있게 옅은 점선 고리만
      body = <circle r={3} fill="none" stroke={color} strokeWidth={1 * ws} strokeDasharray="1.5 1.5" opacity={0.45} />;
      break;
    case 'picot':
      body = picot(false);
      break;
    case 'picot_sl':
      body = picot(true);
      break;
    case 'xdc':
      body = [
        line(-sp, base, sp, top, 'a'),
        line(sp, base, -sp, top, 'b'),
        bar(-sp, top, 6, 'c'),
        bar(sp, top, 6, 'd'),
        ...slashes(-sp, base, sp, top, 1, 'l'),
        ...slashes(sp, base, -sp, top, 1, 'r'),
      ];
      break;
    case 'shell5':
      body = fan(5, false);
      break;
    case 'shell_ch':
      body = fan(5, false, true);
      break;
    case 'dc_v':
      body = fan(3, false, true);
      break;
    case 'pine7':
      body = fan(7, true);
      break;
  }

  return (
    <>
      {body}
      {/* 이랑 꾸밈 (12-21 형진님 기호표): 뒷이랑 = 아래 곧은 선 · 앞이랑 = 위 곧은 선 */}
      {loop === 'back' && <line x1={-4.6} y1={base + 2.4} x2={4.6} y2={base + 2.4} stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />}
      {loop === 'front' && <line x1={-4.6} y1={top - 2.6} x2={4.6} y2={top - 2.6} stroke={color} strokeWidth={SW * ws} strokeLinecap="round" />}
    </>
  );
}

/** 내 기호 조각 하나의 세로 길이 (기호 칸 30 기준) */
export function partHeight(p: Pick<CustomPart, 'sym' | 'n'>): number {
  if (p.sym === 'ch') return 6.5 * Math.max(1, p.n ?? 1);
  return p.sym === 'sl' || p.sym === 'sk' ? 8 : 18;
}

/** 내 기호 조각 하나 (만들기 창의 미리보기도 같이 쓴다) */
export function CustomPartGlyph({ part, color: base = 'currentColor', ws = 1, k = 1 }: { part: CustomPart; color?: string; ws?: number; k?: number }) {
  const color = part.color ?? base;
  const sx = part.scale * (part.flip ? -1 : 1);
  // 조각을 키워도 선은 굵어지지 않게 (12-21 형진님: 내 기호만 두꺼워 보임)
  const w = ws / Math.max(0.05, Math.abs(part.scale));
  // k: 도식에서 단 높이에 맞춘 배율. 앱 기호처럼 길이(높이)와 자리만 늘리고 막대 · × · 사슬 고리 크기는 그대로 둔다
  const h = partHeight(part) * k;
  return (
    <g transform={`translate(${part.x * k} ${part.y * k}) rotate(${part.rot}) scale(${sx} ${part.scale})`}>
      {part.sym === 'ch' ? (
        <StitchGlyph sym="ch" standing={Math.max(1, part.n ?? 1)} h={h} color={color} ws={w} />
      ) : (
        <StitchGlyph sym={part.sym} h={h} color={color} ws={w} />
      )}
    </g>
  );
}

/**
 * 내 기호 — 조각을 붙인 모양 또는 원 안 글자. 좌표는 기호 칸(30×30, h=18) 기준이라 h 에 맞춰 늘린다.
 * 목록 · 작품에서 모두 지워져 모양을 모르면 「?」를 그린다.
 */
export function CustomGlyph({ symbol, h = 18, color: base = 'currentColor', ws = 1, post }: { symbol: CustomSymbol | null; h?: number; color?: string; ws?: number; post?: Props['post'] }) {
  const k = h / 18;
  const color = (symbol?.kind === 'letter' && symbol.color) || base;
  if (!symbol || symbol.kind === 'letter' || symbol.parts.length === 0) {
    const text = symbol ? (symbol.kind === 'letter' ? symbol.letter || '?' : symbol.short.slice(0, 1)) : '?';
    return (
      <g transform={`scale(${k})`}>
        <circle r={8.5} fill="none" stroke={color} strokeWidth={(1.4 * ws) / k} />
        <text y={text.length > 1 ? 3.6 : 4.2} textAnchor="middle" fontSize={text.length > 1 ? 9 : 11.5} fontWeight={700} fill={color} style={{ fontFamily: 'inherit' }}>
          {text}
        </text>
      </g>
    );
  }
  // 앱 기호와 같은 방식으로 키운다: 높이 · 자리만 h 에 맞춰 늘리고 선 · 막대 · 고리 크기는 그대로.
  // 예전에는 기호 전체를 통째로 키워서 도식에서 앱 기호보다 굵고 넓어 보였고, 넓은 기호는 칸에 맞춰 따로 줄여서
  // 같은 크기로 만든 기호끼리도 크기가 달랐다 (12-21 형진님)
  // post: 원형 도식에서 기둥 사슬만 이음선 위에 곧게 세운다 (자리는 도식 좌표라 k 로 나눈다)
  const main = post ? symbol.parts.findIndex((p) => p.sym === 'ch') : -1;
  return (
    <g>
      {symbol.parts.map((p, i) => (
        <CustomPartGlyph key={i} part={post && i === main ? { ...p, x: post.x / k, y: post.y / k, rot: post.rot } : p} color={color} ws={ws} k={k} />
      ))}
    </g>
  );
}
