import styles from './ErrorScreen.module.css';

export type ErrorArt = 'dropped' | 'tangled';

interface Props {
  /** 큰 글씨 코드 — 숫자 0 은 사슬(○) 기호로 그린다 (없으면 안 그림) */
  code?: string;
  title: string;
  message: React.ReactNode;
  art: ErrorArt;
  /** 버튼 · 링크 */
  children?: React.ReactNode;
  /** 문의할 때 알려줄 오류 번호 */
  reference?: string;
  /** 코드 · 오류 번호 앞 말 — 번역 공급자 밖(global-error)에서도 쓰므로 글자로 받는다 */
  codeLabel?: string;
  referenceLabel?: string;
  /** 화면 전체가 아니라 다른 화면 안의 한 칸으로 (작품 목록 자리 등) */
  compact?: boolean;
}

/** 오류 화면 — 뜨개 도안 그림(놓친 코 / 엉킨 실)과 함께 무엇이 잘못됐고 어떻게 하면 되는지 */
export function ErrorScreen({ code, title, message, art, children, reference, compact, codeLabel, referenceLabel = '오류 번호' }: Props) {
  const Wrap = compact ? 'section' : 'main';
  return (
    <Wrap className={compact ? styles.compact : styles.screen} role={compact ? 'alert' : undefined}>
      <div className={styles.card}>
        <div className={styles.art}>{art === 'dropped' ? <DroppedStitch /> : <TangledYarn />}</div>
        {code && (
          <p className={styles.code} aria-label={codeLabel ?? `오류 ${code}`}>
            {code.split('').map((c, i) =>
              c === '0' ? (
                <svg key={i} className={styles.chain} viewBox="-12 -18 24 36" aria-hidden>
                  <ellipse rx={8.5} ry={13} />
                </svg>
              ) : (
                <span key={i} aria-hidden>
                  {c}
                </span>
              ),
            )}
          </p>
        )}
        <h1 className={styles.title}>{title}</h1>
        <div className={styles.message}>{message}</div>
        {children && <div className={styles.actions}>{children}</div>}
        {reference && <p className={styles.reference}>{referenceLabel} {reference}</p>}
      </div>
    </Wrap>
  );
}

/** 놓친 코: 한 단을 도는 짧은뜨기 중 한 코가 비어 있다 */
function DroppedStitch() {
  const n = 12;
  const missing = 3;
  const at = (i: number, count: number, r: number) => {
    const a = -Math.PI / 2 - (2 * Math.PI * (i + 0.5)) / count;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, rot: (a * 180) / Math.PI + 90 };
  };
  const hole = at(missing, n, 44);
  return (
    <svg viewBox="-64 -64 128 128" width="150" height="150" aria-hidden>
      <circle r={56} className={styles.guide} />
      <circle r={33} className={styles.guide} />
      <circle r={10} className={styles.ring} />
      {Array.from({ length: 6 }, (_, i) => (
        <Cross key={`in${i}`} {...at(i, 6, 22)} />
      ))}
      {Array.from({ length: n }, (_, i) => (i === missing ? null : <Cross key={i} {...at(i, n, 44)} />))}
      <circle cx={hole.x} cy={hole.y} r={8.5} className={styles.hole} />
      <text x={hole.x} y={hole.y + 4} className={styles.holeMark}>
        ?
      </text>
    </svg>
  );
}

/** 엉킨 실: 실뭉치에서 풀려 나온 실이 엉켜 있다 */
function TangledYarn() {
  return (
    <svg viewBox="-80 -60 160 120" width="170" height="128" aria-hidden>
      <g className={styles.yarn}>
        <circle cx={-34} cy={6} r={26} className={styles.ball} />
        <path d="M-56 -6 C -40 -20, -20 -16, -10 6" />
        <path d="M-58 10 C -40 -4, -22 0, -12 20" />
        <path d="M-50 26 C -40 12, -24 14, -18 28" />
        <path d="M-44 -18 C -30 -2, -36 18, -50 30" />
        <path
          className={styles.loose}
          d="M-10 6 C 6 -30, 34 -26, 30 -6 C 26 14, -4 10, 10 -12 C 22 -32, 56 -20, 48 2 C 42 20, 14 16, 26 -4 C 36 -22, 68 6, 62 28 C 58 42, 40 40, 46 26"
        />
      </g>
      <g className={styles.hook}>
        <line x1={20} y1={44} x2={68} y2={-30} />
        <path d="M68 -30 q 4 -6 -1 -9" />
      </g>
    </svg>
  );
}

function Cross({ x, y, rot }: { x: number; y: number; rot: number }) {
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(1)})`} className={styles.cross}>
      <line x1={-5} y1={-5} x2={5} y2={5} />
      <line x1={5} y1={-5} x2={-5} y2={5} />
    </g>
  );
}
