import { describe, expect, it } from 'vitest';
import { MAX_ROUND_TOKENS, parsePattern } from './parser';
import { serializePattern } from './serialize';
import { validatePattern } from './validate';

const syms = (text: string, i = 0) => parsePattern(text).rounds[i].tokens.map((t) => t.sym);

describe('parsePattern', () => {
  it('매직링 시작과 기대 콧수를 읽는다', () => {
    const p = parsePattern('1단: 매직링에 짧은뜨기 6코 (6코)');
    expect(p.start).toEqual({ type: 'magic', chains: 0, ring: 'spiral' });
    expect(p.rounds[0].tokens).toHaveLength(6);
    expect(p.rounds[0].expected).toBe(6);
    expect(p.warnings).toEqual([]);
  });

  it('긴 기호 이름을 먼저 매칭한다 (짧은뜨기 늘리기 ≠ 짧은뜨기)', () => {
    expect(syms('짧은뜨기 늘리기 2번')).toEqual(['inc', 'inc']);
    expect(syms('긴뜨기 늘리기 1, 한길긴뜨기 1')).toEqual(['hdc_inc', 'dc']);
  });

  it('괄호 반복을 펼친다', () => {
    expect(syms('3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)')).toHaveLength(12);
    expect(syms('[짧은뜨기 2, 줄이기 1] 3회 반복')).toEqual(['sc', 'sc', 'dec', 'sc', 'sc', 'dec', 'sc', 'sc', 'dec']);
    expect(syms('*한길긴뜨기 3, 사슬 2* x 2')).toEqual(['dc', 'dc', 'dc', 'ch', 'ch', 'dc', 'dc', 'dc', 'ch', 'ch']);
  });

  it('중첩 괄호를 처리한다', () => {
    expect(syms('((짧은뜨기 1, 늘리기 1) x 2, 짧은뜨기 1) x 2')).toHaveLength(10);
  });

  it('숫자가 앞에 오는 표기를 읽는다', () => {
    expect(syms('6코 짧은뜨기')).toEqual(Array(6).fill('sc'));
  });

  it('범위 단(4~6단)을 펼친다', () => {
    const p = parsePattern('시작: 매직링\n1단: 짧은뜨기 6코\n2~4단: 짧은뜨기 6코');
    expect(p.rounds.map((r) => r.number)).toEqual([1, 2, 3, 4]);
  });

  it('뒷이랑을 기록한다', () => {
    const t = parsePattern('뒷이랑 짧은뜨기 2코').rounds[0].tokens;
    expect(t).toEqual([{ sym: 'sc', loop: 'back' }, { sym: 'sc', loop: 'back' }]);
  });

  it('첫 줄의 사슬은 기초 사슬로 분리한다', () => {
    const p = parsePattern('1단: 사슬 6코, 짧은뜨기 4코, 늘리기 4번 (12코)');
    expect(p.start).toEqual({ type: 'chain', chains: 6 });
    expect(p.rounds[0].tokens).toHaveLength(8);
  });

  it('사슬만 있는 첫 줄은 단으로 세지 않는다', () => {
    const p = parsePattern('1단: 사슬 8코 (8코)\n2단: 짧은뜨기 8코 (8코)');
    expect(p.start).toEqual({ type: 'chain', chains: 8 });
    expect(p.rounds).toHaveLength(1);
  });

  it('단 시작 기둥 사슬 수를 코 높이에 맞춘다', () => {
    const p = parsePattern('짧은뜨기 6\n긴뜨기 6\n한길긴뜨기 6\n두길긴뜨기 6');
    expect(p.rounds.map((r) => r.turningChains)).toEqual([1, 2, 3, 4]);
  });

  it('해석 못한 단어를 경고한다', () => {
    const p = parsePattern('짧은뜨기 6코, 팝콘뜨기 1');
    expect(p.warnings[0].msg).toContain('팝콘');
  });
});

describe('validatePattern', () => {
  const opts = { shape: 'circle' as const, join: 'joined' as const };

  it('정상 원형 도안은 통과한다', () => {
    const p = parsePattern('시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)');
    const r = validatePattern(p, opts);
    expect(r.ok).toBe(true);
    expect(r.rounds.map((x) => x.stitches)).toEqual([6, 12, 18]);
    expect(r.rounds.every((x) => x.status === 'ok')).toBe(true);
  });

  it('적힌 콧수와 계산이 다르면 오류', () => {
    const r = validatePattern(parsePattern('시작: 매직링\n1단: 짧은뜨기 6코 (7코)'), opts);
    expect(r.rounds[0].status).toBe('error');
  });

  it('이전 단 콧수보다 많이 떠 넣으면 오류, 덜 뜨면 경고', () => {
    const over = validatePattern(parsePattern('시작: 매직링\n짧은뜨기 6\n늘리기 7'), opts);
    expect(over.rounds[1].status).toBe('error');
    const under = validatePattern(parsePattern('시작: 매직링\n짧은뜨기 6\n늘리기 5'), opts);
    expect(under.rounds[1].status).toBe('warn');
  });

  it('줄이기는 2코를 소비한다', () => {
    const r = validatePattern(parsePattern('시작: 매직링\n짧은뜨기 6\n줄이기 3 (3코)'), opts);
    expect(r.ok).toBe(true);
    expect(r.rounds[1].status).toBe('ok');
  });
});

describe('serializePattern', () => {
  it('반복 단위를 다시 묶고 parse 와 왕복된다', () => {
    const src = '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)\n4~5단: 짧은뜨기 18코 (18코)';
    const p = parsePattern(src);
    const out = serializePattern(p.start, p.rounds);
    expect(out).toBe(src);
    expect(parsePattern(out).rounds.map((r) => r.tokens)).toEqual(p.rounds.map((r) => r.tokens));
  });
});

describe('parsePattern - 숫자가 들어간 기호 이름', () => {
  it('"3코 늘리기"는 3코 늘리기 1번이다 (늘리기 3번 아님)', () => {
    expect(syms('3코 늘리기 1')).toEqual(['inc3']);
    expect(syms('짧은뜨기 6코, 3코 늘리기 1, 짧은뜨기 5코')).toHaveLength(12);
  });
});

describe('parsePattern - 한 코에 하나씩', () => {
  const base = '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: 늘리기 6번 (12코)\n';

  it('"한코에 하나씩 반복"은 이전 단 콧수만큼 기본 코를 뜬다 (범위 단 포함)', () => {
    const p = parsePattern(base + '3~5단:한코에 하나씩 반복');
    expect(p.warnings).toEqual([]);
    expect(p.rounds.map((r) => r.number)).toEqual([1, 2, 3, 4, 5]);
    for (const r of p.rounds.slice(2)) {
      expect(r.tokens).toHaveLength(12);
      expect(r.tokens.every((t) => t.sym === 'sc')).toBe(true);
    }
  });

  it('기호를 적으면 그 기호로 뜬다', () => {
    const p = parsePattern(base + '3단: 한 코에 한길긴뜨기 하나씩 (12코)');
    expect(p.rounds[2].tokens).toHaveLength(12);
    expect(p.rounds[2].tokens.every((t) => t.sym === 'dc')).toBe(true);
  });

  it('해석 못한 부분은 원래 글 그대로 경고한다', () => {
    const p = parsePattern(base + '3단: 짧은뜨기 12코 뭐라뭐라 반복');
    expect(p.warnings[0].msg).toContain('뭐라뭐라 반복');
  });
});

describe('parsePattern - 반복 정보', () => {
  it('맨 바깥 «( … ) x N» 의 위치 · 길이 · 횟수를 남긴다', () => {
    const r = parsePattern('시작: 매직링\n1단: 짧은뜨기 1, (한길긴뜨기 3, 사슬 2) x 4').rounds[0];
    expect(r.repeat).toEqual({ start: 1, len: 5, times: 4 });
  });
  it('기초 사슬을 떼어내면 반복 위치도 당긴다', () => {
    const r = parsePattern('1단: 사슬 4, (짧은뜨기 2, 사슬 1) x 4').rounds[0];
    expect(r.repeat).toEqual({ start: 0, len: 3, times: 4 });
  });
  it('반복이 없으면 남기지 않는다', () => {
    expect(parsePattern('시작: 매직링\n1단: 짧은뜨기 6').rounds[0].repeat).toBeUndefined();
  });
});

describe('parsePattern - 한 단 코 수 상한', () => {
  const total = (text: string) => parsePattern(text).rounds.reduce((n, r) => n + r.tokens.length, 0);

  it('반복을 겹쳐도 한 단은 상한까지만 펼치고 경고한다 (화면이 멈추지 않게)', () => {
    const p = parsePattern('시작: 매직링\n1단: (((짧은뜨기 1) x 200) x 200) x 5');
    expect(p.rounds[0].tokens.length).toBeLessThanOrEqual(MAX_ROUND_TOKENS);
    expect(p.warnings.some((w) => w.line === 2 && w.msg.includes(`${MAX_ROUND_TOKENS}코`))).toBe(true);
  });

  it('같은 뜨기를 여러 번 적어도 상한을 넘지 않는다', () => {
    const line = Array.from({ length: 10 }, () => '짧은뜨기 500코').join(', ');
    expect(total(`시작: 매직링\n1단: ${line}`)).toBe(MAX_ROUND_TOKENS);
  });

  it('상한 안쪽의 반복은 그대로 펼치고 경고하지 않는다', () => {
    const p = parsePattern('시작: 매직링\n1단: ((짧은뜨기 1, 늘리기 1) x 6) x 2');
    expect(p.rounds[0].tokens.length).toBe(24);
    expect(p.warnings).toEqual([]);
  });
});

describe('parsePattern - 기둥 사슬을 직접 적은 단', () => {
  const round = (line: string, start = '시작: 사슬 12코') => {
    const p = parsePattern(`${start}\n${line}`);
    const r = p.rounds[0];
    return { p, r, stitches: r.tokens.filter((t) => !t.same).length, standing: !!r.tokens[0]?.standing };
  };

  it('«기둥 사슬 3코, 한길긴뜨기 11코 (12코)» — 기둥을 1코로 센다 (기둥포함과 같다)', () => {
    const { p, r, standing } = round('1단: 기둥 사슬 3코, 한길긴뜨기 11코 (12코)');
    expect(p.warnings).toEqual([]);
    expect(standing).toBe(true);
    expect(r.tokens).toHaveLength(12);
    expect(r.turningChains).toBe(0);
    expect(validatePattern(p, { shape: 'flat', join: 'joined' }).rounds[0].stitches).toBe(12);
  });

  it('«기둥 사슬 1코, 짧은뜨기 12코 (12코)» — 적힌 콧수가 기둥 없이 맞으면 세지 않고 기둥만 그린다', () => {
    const { p, r, standing } = round('1단: 기둥 사슬 1코, 짧은뜨기 12코 (12코)');
    expect(p.warnings).toEqual([]);
    expect(standing).toBe(false);
    expect(r.tokens).toHaveLength(12);
    expect(r.turningChains).toBe(1);
  });

  it('콧수가 없으면 관례대로: 한길긴뜨기 이상은 1코로 세고, 짧은뜨기는 세지 않는다', () => {
    expect(round('1단: 기둥 사슬 3코, 한길긴뜨기 11코').standing).toBe(true);
    const sc = round('1단: 기둥 사슬 1코, 짧은뜨기 12코');
    expect(sc.standing).toBe(false);
    expect(sc.r.tokens).toHaveLength(12);
  });

  it('적은 사슬 수만큼 기둥을 그린다 (세지 않을 때)', () => {
    expect(round('1단: 기둥 사슬 2코, 짧은뜨기 12코 (12코)').r.turningChains).toBe(2);
  });

  it('«기둥 3코» · «사슬 3코(기둥)» 처럼 적어도 같다', () => {
    for (const line of ['1단: 기둥 3코, 한길긴뜨기 11코 (12코)', '1단: 사슬 3코(기둥), 한길긴뜨기 11코 (12코)', '1단: 기둥사슬 3, 한길긴뜨기 11코 (12코)']) {
      const { p, standing, r } = round(line);
      expect(p.warnings, line).toEqual([]);
      expect(standing, line).toBe(true);
      expect(r.tokens, line).toHaveLength(12);
    }
  });

  it('원형 단에서도 같다 — 기둥 + 한길긴뜨기 11코 = 12코', () => {
    const p = parsePattern('시작: 원형뜨기\n1단: 기둥 사슬 3코, 한길긴뜨기 11코 (12코)');
    expect(p.warnings).toEqual([]);
    expect(validatePattern(p, { shape: 'circle', join: 'joined' }).rounds[0].stitches).toBe(12);
  });

  it('단 중간의 사슬은 그대로 사슬이다 (기둥이 아니다)', () => {
    const { r, standing } = round('1단: 짧은뜨기 4코, 사슬 3코, 짧은뜨기 8코');
    expect(standing).toBe(false);
    expect(r.tokens.filter((t) => t.sym === 'ch')).toHaveLength(3);
  });
});

describe('parsePattern - 사슬 구멍에 떠 넣기', () => {
  const NET = '시작: 매직링\n1단: 짧은뜨기 6코 (6코)\n2단: (짧은뜨기 1, 사슬 3) x 6';
  const last = (text: string) => {
    const p = parsePattern(text);
    return { p, r: p.rounds[p.rounds.length - 1], v: validatePattern(p, { shape: 'circle', join: 'spiral' }) };
  };
  const marks = (text: string) => last(text).r.tokens.map((t) => `${t.sym}${t.space ? '@' : ''}${t.same ? '=' : ''}`).join(' ');

  it('«사슬» 을 사슬뜨기로 읽지 않고, 코를 구멍 하나에 모은다', () => {
    const { p, r, v } = last(`${NET}\n3단: (사슬 구멍에 짧은뜨기 3코) x 6 (18코)`);
    expect(p.warnings).toEqual([]);
    expect(r.tokens.filter((t) => t.sym === 'ch')).toHaveLength(0);
    expect(r.tokens.filter((t) => t.space)).toHaveLength(6);
    expect(v.rounds[2]).toMatchObject({ stitches: 18, status: 'ok' });
  });

  it('여러 말투를 같게 읽는다', () => {
    for (const how of ['사슬 구멍에', '사슬 3코 구멍에', '사슬 공간에', '사슬 고리 안에', '구멍마다', '앞 단 사슬 구멍에']) {
      const line = `${NET}\n3단: (${how} 짧은뜨기 3코) x 6 (18코)`;
      expect(last(line).p.warnings, how).toEqual([]);
      expect(marks(line).startsWith('sc@ sc= sc= sc@'), how).toBe(true);
    }
  });

  it('괄호 묶음을 한 구멍에 — 묶음 안 사슬도 같은 구멍', () => {
    expect(marks(`${NET}\n3단: 사슬 구멍에 (한길긴뜨기 2, 사슬 2, 한길긴뜨기 2)`)).toBe('dc@ dc= ch= ch= dc= dc=');
  });

  it('구멍 뒤 사슬은 구멍 묶음이 아니다', () => {
    expect(marks(`${NET}\n3단: (사슬 구멍에 짧은뜨기 1, 사슬 3) x 2`)).toBe('sc@ ch ch ch sc@ ch ch ch');
  });

  it('묶음 끝에 붙여도 같다 — «(짧은뜨기 3코 사슬 구멍에)»', () => {
    expect(marks(`${NET}\n3단: (짧은뜨기 3코 사슬 구멍에) x 2`)).toBe('sc@ sc= sc= sc@ sc= sc=');
  });

  it('이전 단에 사슬이 없으면 알려 준다', () => {
    const { v } = last('시작: 매직링\n1단: 짧은뜨기 6코\n2단: (사슬 구멍에 짧은뜨기 2코) x 6');
    expect(v.rounds[1].status).toBe('warn');
    expect(v.rounds[1].messages[0]).toContain('사슬 구멍이 없습니다');
  });

  it('«매직링 고리 안에» 는 사슬 구멍이 아니다', () => {
    const p = parsePattern('시작: 매직링\n1단: 매직링 고리 안에 짧은뜨기 6코 (6코)');
    expect(p.warnings).toEqual([]);
    expect(p.rounds[0].tokens.some((t) => t.space)).toBe(false);
  });

  it('글로 되돌려도 같은 단이 된다', () => {
    const text = `${NET}\n3단: (사슬 구멍에 (한길긴뜨기 2, 사슬 2, 한길긴뜨기 2)) x 6\n4단: (사슬 구멍에 짧은뜨기 5코) x 6`;
    const p = parsePattern(text);
    const again = parsePattern(serializePattern(p.start, p.rounds));
    expect(again.rounds.map((r) => r.tokens)).toEqual(p.rounds.map((r) => r.tokens));
  });
});
