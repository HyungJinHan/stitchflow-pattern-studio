import { STITCHES } from './stitches';
import type { BuiltinId } from './types';

// 영어 도안 읽기 (목업 3) — 영어 줄을 앱이 읽는 한국어 표기로 옮겨 적은 뒤 같은 파서로 읽는다.
// 사용자 글은 그대로 두고, 읽을 때만 옮긴다. 모르는 말은 그대로 남아 지금처럼 «모르는 부분» 으로 알려 준다.
//
//   Start: MR                        → 시작: 매직링
//   Rnd 1: 6 sc in MR (6)            → 1단: 6 짧은뜨기 매직링에 (6)
//   Rnd 3: (sc, inc) x 6 (18)        → 3단: (짧은뜨기, 늘리기) x 6 (18)
//   Rnds 4-6: sc in each st around   → 4~6단: 짧은뜨기 한 코에 하나씩
//   Row 2: ch 1, turn, sc 10 (10)    → 2단: 기둥 사슬 1코, 짧은뜨기 10 (10)

/** 기호마다 영어 이름 — 첫째가 기호표에 보이는 이름, 나머지는 함께 읽는 다른 표기 */
export const EN_NAMES: Partial<Record<BuiltinId, string[]>> = {
  sc: ['sc', 'single crochet'],
  hdc: ['hdc', 'half double crochet'],
  dc: ['dc', 'double crochet'],
  tr: ['tr', 'treble crochet', 'treble', 'trc'],
  dtr: ['dtr', 'double treble crochet', 'double treble'],
  ch: ['ch', 'chain', 'chains'],
  sl: ['sl st', 'slip stitch', 'slst'],
  rsc: ['rev sc', 'reverse sc', 'reverse single crochet', 'crab stitch'],
  sk: ['sk', 'skip'],
  inc: ['inc', 'increase', 'sc inc'],
  dec: ['sc2tog', 'dec', 'decrease', 'invdec', 'inv dec', 'invisible decrease', 'sc dec'],
  sc3tog: ['sc3tog'],
  hdc_inc: ['hdc inc'],
  hdc_dec: ['hdc2tog', 'hdc dec'],
  hdc3tog: ['hdc3tog'],
  dc_inc: ['dc inc'],
  dc_dec: ['dc2tog', 'dc dec'],
  dc3tog: ['dc3tog'],
  dc4tog: ['dc4tog'],
  tr_inc: ['tr inc'],
  tr2tog: ['tr2tog'],
  tr3tog: ['tr3tog'],
  fpsc: ['FPsc', 'front post sc'],
  bpsc: ['BPsc', 'back post sc'],
  fphdc: ['FPhdc', 'front post hdc'],
  bphdc: ['BPhdc', 'back post hdc'],
  fpdc: ['FPdc', 'front post dc', 'front post double crochet'],
  bpdc: ['BPdc', 'back post dc', 'back post double crochet'],
  fptr: ['FPtr', 'front post tr'],
  bptr: ['BPtr', 'back post tr'],
  xdc: ['crossed dc', 'cross dc'],
  dc_v: ['V-st', 'v stitch'],
  shell5: ['5-dc shell', 'shell'],
  dc_bob3: ['3-dc bobble', 'bobble'],
  dc_pop5: ['5-dc popcorn', 'popcorn'],
  picot: ['picot'],
};
/** 기호표에만 보이는 이름 (이랑뜨기는 «BLO · FLO» 를 앞에 붙여 읽는다) */
const EN_LABEL_EXTRA: Partial<Record<BuiltinId, string>> = { sc_blo: 'BLO sc', sc_flo: 'FLO sc', dc_blo: 'BLO dc' };

/** 기호표의 영어 이름 (없으면 null) */
export function englishName(sym: string): string | null {
  return EN_NAMES[sym as BuiltinId]?.[0] ?? EN_LABEL_EXTRA[sym as BuiltinId] ?? null;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&').replace(/\s+/g, '\\s*');
/** 영어 이름 → 한국어 이름 (긴 이름부터) */
const NAME_LIST: [string, string][] = Object.entries(EN_NAMES)
  .flatMap(([sym, names]) => (names ?? []).map((n): [string, string] => [n, STITCHES[sym as BuiltinId].name]))
  .sort((a, b) => b[0].length - a[0].length);
const NAME_RE = new RegExp(`(?<![A-Za-z])(${NAME_LIST.map(([n]) => esc(n)).join('|')})(?![A-Za-z])`, 'gi');
const NAME_OF = new Map(NAME_LIST.map(([n, ko]) => [n.replace(/\s+/g, '').toLowerCase(), ko]));
const koName = (word: string) => NAME_OF.get(word.replace(/\s+/g, '').toLowerCase()) ?? word;
/** 한 자리에 2 · 3코 = 늘리기 */
const INC_OF: Record<string, [BuiltinId, BuiltinId]> = { sc: ['inc', 'inc3'], hdc: ['hdc_inc', 'hdc_inc3'], dc: ['dc_inc', 'dc_inc3'], tr: ['tr_inc', 'tr_inc3'] };

/** 영어 낱말 — 한글이 없고 이런 말이 있으면 영어 줄로 본다 */
const ENGLISH_WORD_RE = new RegExp(
  `(?<![A-Za-z])(?:rnds?|rounds?|rows?|start|magic\\s*ring|mr|repeat|rep|times|around|each|turn|join|ring|blo|flo|${NAME_LIST.map(([n]) => esc(n)).join('|')})(?![A-Za-z])`,
  'i',
);
const HANGUL_RE = /\p{Script=Hangul}/u;
/** 코가 없는 마무리 줄 — 메모로 읽는다 */
const NOTE_RE = /^\s*(?:fasten\s*off|fo\b|finish|stuff|weave|cut\s+(?:the\s+)?yarn|leave\s+(?:a\s+)?(?:long\s+)?tail|sew|note|notes?:)/i;
const ROUND_RE =
  /^\s*(?:rnds?|rounds?|rows?|r)\s*\.?\s*(\d+)(?:\s*(?:-|–|~|to|thru|through|&|and)\s*(?:rnds?|rounds?|rows?|r)?\s*(\d+))?\s*[:.)]?\s*/i;
const START_EN_RE = /^\s*(?:start|begin(?:ning)?|foundation)\s*[:：]\s*/i;
const RING_ONLY_RE = /^\s*(?:make\s+(?:a\s+)?)?(?:mr|magic\s*(?:ring|circle|loop)|adjustable\s*ring)\.?\s*$/i;
const RING_WORD_RE = /(?<![A-Za-z])(?:mr|magic\s*(?:ring|circle|loop)|adjustable\s*ring)(?![A-Za-z])/gi;

/** 한 줄이 영어 도안이면 앱이 읽는 표기로 옮겨 돌려준다 (영어 줄이 아니면 null) */
export function fromEnglish(raw: string): string | null {
  const line = raw.trim();
  if (!line || line.startsWith('#') || line.startsWith('//') || HANGUL_RE.test(line)) return null;
  if (NOTE_RE.test(line)) return `# ${line}`;
  if (!ENGLISH_WORD_RE.test(line)) return null;
  if (RING_ONLY_RE.test(line)) return '시작: 매직링';

  let head = '';
  let body = line;
  const st = body.match(START_EN_RE);
  const rd = st ? null : body.match(ROUND_RE);
  if (st) {
    head = '시작: ';
    body = body.slice(st[0].length);
  } else if (rd) {
    head = `${rd[1]}${rd[2] ? `~${rd[2]}` : ''}단: `;
    body = body.slice(rd[0].length);
  }

  body = body
    // 콧수 «(18 sts)» · «- 18 sts» · «= 18»
    .replace(/[([]\s*(\d+)\s*(?:sts?|stitches)\.?\s*[)\]]\s*\.?\s*$/i, ' ($1)')
    .replace(/\s*(?:[-–—:=]|total)\s*(\d+)\s*(?:sts?|stitches)\.?\s*$/i, ' ($1)')
    .replace(/\.\s*$/, '')
    .replace(/\.\s*(?=[([])/g, ' ')
    // 사슬로 고리 만들기 · 단 잇기 · 뒤집기
    .replace(/,?\s*(?:and\s+)?join\s+(?:with\s+(?:a\s+)?sl(?:ip)?\s*st(?:itch)?\s+)?(?:in)?to\s+(?:form\s+)?a\s+ring/gi, ' 고리로 이어')
    .replace(/,?\s*(?:sl(?:ip)?\s*st(?:itch)?\s+(?:in(?:to)?\s+)?(?:the\s+)?(?:first|1st|top|beg(?:inning)?)[^,()]*?\s+)?to\s+join\b[^,()]*/gi, '')
    .replace(/,?\s*join\s+with\s+(?:a\s+)?sl(?:ip)?\s*st(?:itch)?[^,()]*/gi, '')
    .replace(/,?\s*\bturn\b\.?/gi, '')
    .replace(/\((?:does\s*n[o']t|doesn't)\s+count[^)]*\)/gi, '')
    .replace(/\(counts?\s+as[^)]*\)/gi, '');

  // 단 앞 기둥 사슬 «ch 3, 11 dc …»
  if (head && head !== '시작: ') body = body.replace(/^\s*ch(?:ain)?\s*(\d+)\s*[,;]\s*(?=\S)/i, '기둥 사슬 $1코, ');

  // 뒷이랑 · 앞이랑 — 뜨기 바로 앞이면 그 뜨기에만, 아니면(«sc in BLO» · «(BLO)») 줄의 모든 기본 뜨기에
  let loopAll: string | null = null;
  const LOOP_RE = /(?:\(?\s*(?:in\s+)?(?:the\s+)?\b(blo|flo|back\s+loops?(?:\s+only)?|front\s+loops?(?:\s+only)?)\b\s*\)?)/gi;
  body = body.replace(LOOP_RE, (m, w: string, off: number, all: string) => {
    const ko = /^b/i.test(w) ? '뒷이랑' : '앞이랑';
    const after = all.slice(off + m.length);
    if (!m.includes('(') && /^\s*(?:\d+\s*)?(?:sc|hdc|dc|single|half|double)\b/i.test(after)) return ` ${ko} `;
    loopAll = ko;
    return ' ';
  });

  // 기초 사슬 첫 단 «sc in 2nd ch from hook and each ch across» = 사슬마다 1코 (적힌 콧수가 있으면 그 수만큼)
  const HOOK_RE = /\s+in\s+(?:the\s+)?(?:\d+(?:st|nd|rd|th)|second|third|fourth)\s+ch(?:ain)?\s+from\s+(?:the\s+)?hook(?:\s*,?\s*(?:and\s+)?(?:in\s+)?(?:each|every)\s+(?:ch|chain|st)(?:\s+across)?)?/i;
  const fromHook = HOOK_RE.test(body);
  if (fromHook) body = body.replace(HOOK_RE, ' ⁂HOOK ');

  body = body
    // 한 자리에 2 · 3코 = 늘리기 «2 sc in next st» · «2 sc in each st around»
    .replace(/\b([23])\s*(sc|hdc|dc|tr)\s+in\s+(?:the\s+)?(?:same|next|each|every)?\s*(?:st|stitch|sc)\b(\s+around)?/gi, (_m, n: string, s: string, around?: string) => {
      const sym = INC_OF[s.toLowerCase()][n === '2' ? 0 : 1];
      return ` ${STITCHES[sym].name}${/each|every/i.test(_m) || around ? ' 한 코에 하나씩' : ''} `;
    })
    // «sc in next 3 sts» = 짧은뜨기 3
    .replace(/\s+in\s+(?:each\s+of\s+)?(?:the\s+)?next\s+(\d+)\s*(?:sts?|stitches)?/gi, ' $1')
    .replace(/\s+in\s+(?:the\s+)?next\s+(?:st|stitch)\b/gi, '')
    // 반복
    .replace(/\*([^*]+?)[;,]?\s*rep(?:eat)?\s+from\s*\*\s*(\d+)\s*more\s*times?/gi, (_m, g: string, n: string) => `(${g}) x ${parseInt(n, 10) + 1}`)
    .replace(/\brep(?:eat)?\s+(?:from\s*\*\s*)?(\d+)\s*more\s*times?/gi, (_m, n: string) => `x ${parseInt(n, 10) + 1}`)
    .replace(/\b(?:rep(?:eat)?\s+)?(\d+)\s*times\b/gi, 'x $1')
    .replace(/\)\s*(\d+)\s*[x×]/g, ') x $1')
    // 한 바퀴 모두 «sc around» · «sc in each st»
    .replace(/(?:\s+in)?\s+(?:each|every)\s+(?:st|stitch)(?:\s+around)?\b|\s+around\b|\s+across\b/gi, ' 한 코에 하나씩')
    .replace(/\s+in(?:to)?\s+(?:the\s+)?(?=mr\b|magic|adjustable)/gi, ' ')
    .replace(/\s+in(?:to)?\s+(?:the\s+)?ring\b/gi, '')
    .replace(RING_WORD_RE, ' 매직링에 ')
    .replace(NAME_RE, (w) => ` ${koName(w)} `)
    .replace(/(?<![A-Za-z])sts?(?![A-Za-z])/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,)\]])/g, '$1')
    .replace(/([([])\s+/g, '$1')
    .trim();

  if (fromHook) {
    const m = body.match(/^(.*?)\s*⁂HOOK\s*\((\d+)\)$/);
    body = m ? `${m[1]} ${m[2]} (${m[2]})` : body.replace(/\s*⁂HOOK\s*/, ' 한 코에 하나씩 ').trim();
  }
  if (head === '시작: ') body = body.replace(/매직링에/g, '매직링');
  if (loopAll) body = body.replace(/(?<!뒷이랑 |앞이랑 )(한길긴뜨기|긴뜨기|짧은뜨기)(?![\p{Script=Hangul}])/gu, `${loopAll} $1`);
  return head + body;
}
