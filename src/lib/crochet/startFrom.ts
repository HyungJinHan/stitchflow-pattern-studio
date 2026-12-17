import { FROM_RE, MOVE_RE, ROUND_PREFIX_RE, ROW_FROM_LEAD_RE, ROW_FROM_PAREN_RE, START_RE } from './parser';

// 둘레뜨기(펼친 그림)의 단 시작 자리를 글에 적는다 — 설정 칸 · 도식의 기둥 끌기가 쓴다.
//  글이 하나뿐인 원본이라, 칸이나 도식으로 바꿔도 결국 이 두 함수로 글을 고친다.

/** 시작 줄의 «, 오른쪽에서 N코째부터» 를 바꾼다. from 이 1 이하 · null 이면 지운다. 시작 줄이 없으면 그대로 돌려준다 */
export function setStartFrom(text: string, from: number | null): string {
  const lines = text.split('\n');
  const i = lines.findIndex((l) => START_RE.test(l));
  if (i < 0) return text;
  const bare = lines[i].replace(FROM_RE, '').replace(/\s+$/, '');
  lines[i] = from != null && from > 1 ? `${bare}, 오른쪽에서 ${from}코째부터` : bare;
  return lines.join('\n');
}

/**
 * 원문 줄(1부터)의 단 이름에 «(N코째부터)» 를 붙이거나 바꾼다. from 이 null 이면 지운다.
 *  «5~8단: …» 같은 범위 줄이면 범위 전체가 바뀐다. 단 이름이 없는 줄이면 그대로 돌려준다.
 */
export function setRowFrom(text: string, lineNo: number, from: number | null): string {
  const lines = text.split('\n');
  const raw = lines[lineNo - 1];
  if (raw == null) return text;
  const lead = raw.match(/^\s*/)?.[0] ?? '';
  let body = raw.slice(lead.length).replace(ROW_FROM_PAREN_RE, '');
  const pm = body.match(ROUND_PREFIX_RE);
  if (!pm) return text;
  let rest = body.slice(pm[0].length);
  if (ROW_FROM_LEAD_RE.test(rest)) rest = rest.replace(ROW_FROM_LEAD_RE, '');
  const head = pm[0].replace(/\s*([:：.)])\s*$/, '');
  const orig = pm[0].match(/([:：.)])\s*$/)?.[1] ?? ':';
  const sep = from != null ? ':' : orig;
  body = `${head}${from != null ? ` (${from}코째부터)` : ''}${sep} ${rest}`;
  lines[lineNo - 1] = lead + body.replace(/\s+$/, '');
  return lines.join('\n');
}

/**
 * 원문 줄(1부터)의 단 앞 «빼뜨기 N코로 이동,» 을 바꾼다 (둘레뜨기에서 이동한 단의 기둥 끌기). by 가 null · 0 이면 지운다.
 *  단 이름 «(N코째부터)» 는 그대로 둔다. 단 이름이 없는 줄이면 그대로 돌려준다.
 */
export function setRowMove(text: string, lineNo: number, by: number | null): string {
  const lines = text.split('\n');
  const raw = lines[lineNo - 1];
  if (raw == null) return text;
  const pm = raw.match(ROUND_PREFIX_RE);
  if (!pm) return text;
  // 단 이름 뒤 «(N코째부터)» 까지 지나서 이동 문구를 찾는다
  let head = pm[0];
  let rest = raw.slice(pm[0].length);
  const rf = rest.match(ROW_FROM_LEAD_RE);
  if (rf) {
    head += rf[0];
    rest = rest.slice(rf[0].length);
  }
  rest = rest.replace(MOVE_RE, '');
  lines[lineNo - 1] = `${head.replace(/\s*$/, ' ')}${by ? `빼뜨기 ${by}코로 이동, ` : ''}${rest}`.replace(/\s+$/, '');
  return lines.join('\n');
}
