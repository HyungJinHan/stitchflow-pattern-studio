import type { LoopMod, StitchId } from '@/lib/crochet/types';

interface Props {
  sym: StitchId;
  /** 기호 세로 길이 (아래 = 떠 들어가는 자리, 위 = 코 머리) */
  h?: number;
  /** 늘리기/줄이기 벌어짐 폭 */
  spread?: number;
  color?: string;
  loop?: LoopMod;
}

const SW = 1.7;

/** JIS/한국식 코바늘 기호. 로컬 좌표계에서 위쪽(-y)이 코 머리 방향. */
export function StitchGlyph({ sym, h = 18, spread = 12, color = 'currentColor', loop }: Props) {
  const top = -h / 2;
  const base = h / 2;
  const sp = spread / 2;
  const line = (x1: number, y1: number, x2: number, y2: number, k?: string | number) => (
    <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={SW} strokeLinecap="round" />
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

  let body: React.ReactNode;
  switch (sym) {
    case 'ch':
      body = <ellipse rx={5.4} ry={3.2} fill="none" stroke={color} strokeWidth={1.5} />;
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
    case 'inc':
      // 상단 가로선 없는 순수 ∨
      body = (
        <polyline points={`${-sp},${top} 0,${base} ${sp},${top}`} fill="none" stroke={color} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />
      );
      break;
    case 'inc3':
      body = [line(0, base, -sp, top, 'a'), line(0, base, 0, top, 'b'), line(0, base, sp, top, 'c')];
      break;
    case 'dec':
      body = (
        <polyline points={`${-sp},${base} 0,${top} ${sp},${base}`} fill="none" stroke={color} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />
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
    case 'hdc_dec':
    case 'dc_dec':
      body = [
        line(-sp, base, 0, top, 'a'),
        line(sp, base, 0, top, 'b'),
        bar(0, top, 10, 'c'),
        ...(sym === 'dc_dec' ? [...slashes(-sp, base, 0, top, 1, 'l'), ...slashes(sp, base, 0, top, 1, 'r')] : []),
      ];
      break;
  }

  return (
    <>
      {body}
      {loop === 'back' && (
        <path d={`M-5,${base + 1.5} Q0,${base + 6} 5,${base + 1.5}`} fill="none" stroke={color} strokeWidth={1.3} />
      )}
      {loop === 'front' && (
        <path d={`M-5,${base + 5} Q0,${base} 5,${base + 5}`} fill="none" stroke={color} strokeWidth={1.3} />
      )}
    </>
  );
}
