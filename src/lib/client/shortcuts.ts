/** 작품 화면 단축키 — 단축키 창(⌨)과 실제 키 처리가 이 목록 하나를 함께 쓴다 */

export type ShortcutId = 'save' | 'undo' | 'redo' | 'revert' | 'help' | 'print' | 'zoomIn' | 'zoomOut' | 'zoomFit' | 'zoomWheel';

export interface Shortcut {
  id: ShortcutId;
  label: string;
  /** 단축키 창에 보일 설명 */
  desc: string;
  /** Ctrl(맥은 ⌘)을 누르는가 */
  mod?: boolean;
  alt?: boolean;
  shift?: boolean;
  /** KeyboardEvent.code (맥에서 Option 을 누르면 key 가 바뀌므로 code 로 맞춘다) */
  code?: string;
  /** KeyboardEvent.key (기호 키) */
  key?: string;
  /** 글을 쓰는 중(입력칸 · 도안 글)에도 동작하는가 */
  inInput: boolean;
  /** 서술형 도안 칸에서는 동작하는가 (다른 입력칸에서는 브라우저에 맡긴다) */
  inPattern?: boolean;
  /** 키로 처리하지 않는다 (브라우저 기본 동작 · 휠 등, 목록에만 보인다) */
  browser?: boolean;
  /** 실제로 누르는 법 (기호 키), 예: 'Shift + /' */
  hint?: string;
  /** code 와 같이 받는 키 (숫자 키패드 등) */
  codes?: string[];
  /** Shift 를 눌러도 같다 (+ 는 Shift + = 로 누르는 자판이 많다) */
  anyShift?: boolean;
  /** 화면에 보일 키 이름 (code 대신), 예: '+' */
  show?: string;
}

export const SHORTCUTS: Shortcut[] = [
  { id: 'save', label: '저장', desc: '바꾼 도안 · 제목을 저장합니다', mod: true, code: 'KeyS', inInput: true },
  { id: 'undo', label: '실행 취소', desc: '서술형 도안 글과 도식에서 한 변경을 마지막 것부터 한 단계씩 되돌립니다. 커서가 글칸에 있든 도식에 있든 같습니다', mod: true, code: 'KeyZ', inInput: false, inPattern: true },
  { id: 'redo', label: '다시 실행', desc: '실행 취소한 변경을 다시 합니다', mod: true, shift: true, code: 'KeyZ', inInput: false, inPattern: true },
  { id: 'revert', label: '되돌리기', desc: '마지막으로 저장한 상태로 돌아갑니다 (묻고 나서)', mod: true, alt: true, code: 'KeyZ', inInput: true },
  { id: 'print', label: '인쇄', desc: '인쇄 설정 창을 엽니다. 인쇄할 파츠, 배치(위아래 · 나란히), 서술형 도안(적힌 그대로 · 반복 줄여서)을 고른 뒤 A4 용지로 인쇄합니다', mod: true, code: 'KeyP', inInput: true },
  // 확대 · 축소 (12-18 형진님): 브라우저 화면 확대 대신 도식만 키운다
  { id: 'zoomIn', label: '도식 확대', desc: '기호 도안을 20%씩 크게 봅니다 (최대 400%)', mod: true, code: 'Equal', codes: ['NumpadAdd'], anyShift: true, show: '+', inInput: true },
  { id: 'zoomOut', label: '도식 축소', desc: '기호 도안을 20%씩 작게 봅니다 (최소 50%)', mod: true, code: 'Minus', codes: ['NumpadSubtract'], anyShift: true, show: '-', inInput: true },
  { id: 'zoomFit', label: '화면에 맞추기', desc: '기호 도안 전체가 한눈에 보이게 배율을 맞춥니다', mod: true, code: 'Digit0', codes: ['Numpad0'], show: '0', inInput: true },
  // 휠은 Studio 의 wheel 처리에서 받는다. 확대 버튼 가까이 보이게 키 목록에 둔다 (12-18 형진님)
  { id: 'zoomWheel', label: '휠로 확대 · 축소', desc: '도식 위에서 휠을 위로 굴리면 크게, 아래로 굴리면 작게 봅니다. 트랙패드는 두 손가락을 벌리거나 오므립니다', mod: true, show: '휠', browser: true, inInput: true },
  { id: 'help', label: '단축키 보기', desc: '이 창을 엽니다', key: '?', shift: true, hint: 'Shift + /', inInput: false },
];

/** 도안 위 마우스 조작 (단축키 창 아래쪽에 함께 보인다). 키를 같이 누르면 keys 를 키 상자로 그린다 */
export const MOUSE_HINTS: { what: string; keys?: string[]; macKeys?: string[]; how: string }[] = [
  { what: '코 클릭', how: '기호를 차례로 바꿉니다' },
  { what: '코 우클릭', how: '코를 지웁니다' },
  { what: '기호를 끌어 코 위에 놓기', how: '그 기호로 바꿉니다' },
  { what: '기호를 끌어 코 사이 + 에 놓기', how: '코를 끼워 넣습니다' },
  { what: '기호를 끌어 바깥 점선에 놓기', how: '새 단을 만듭니다' },
  { what: '휠 버튼을 누른 채 끌기', how: '도식을 잡고 옮깁니다' },
  { what: '휠 버튼이 없으면', keys: ['Space', '끌기'], how: '스페이스를 누른 채 끌어 도식을 옮깁니다' },
  { what: '칠하기 모드에서', keys: ['Alt', '클릭'], macKeys: ['⌥', '클릭'], how: '같은 기호를 모두 칠합니다' },
  { what: '칠하기 모드에서', keys: ['Shift', '클릭'], macKeys: ['⇧', '클릭'], how: '앞에 누른 코부터 여기까지 칠합니다' },
];

export function isMac(platform: string): boolean {
  return /mac|iphone|ipad|ipod/i.test(platform);
}

/**
 * 화면에 보일 키 묶음, 예: ['⌘', 'S'] · ['Ctrl', 'Alt', 'Z'] · ['⌥', '⌘', 'Z']
 * 맥은 Apple 메뉴 표기 순서(⌥ → ⌘), 윈도우는 Ctrl → Alt.
 */
export function keysOf(s: Shortcut, mac: boolean): string[] {
  const out: string[] = [];
  // 기호 키(?)는 Shift 를 hint 로 따로 적는다
  const shift = s.shift && !s.key;
  if (mac) {
    if (s.alt) out.push('⌥');
    if (shift) out.push('⇧');
    if (s.mod) out.push('⌘');
  } else {
    if (s.mod) out.push('Ctrl');
    if (s.alt) out.push('Alt');
    if (shift) out.push('Shift');
  }
  if (s.key) out.push(s.key);
  else if (s.show) out.push(s.show);
  else if (s.code) out.push(s.code.replace(/^Key/, ''));
  return out;
}

/** 말풍선 · 메뉴에 보일 키 묶음 (Keys 상자로 그린다), 예: ['Ctrl', 'Alt', 'Z'] · ['⌥', '⌘', 'Z'] · ['Shift', '/'] */
export function shortcutKeys(id: ShortcutId, mac: boolean): string[] {
  const s = SHORTCUTS.find((x) => x.id === id);
  if (!s) return [];
  if (s.hint) return s.hint.split(' + ');
  return keysOf(s, mac);
}

interface KeyLike {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/**
 * 눌린 키에 맞는 단축키 (앱이 처리하는 것만, 없으면 null)
 * typing: 글을 쓰는 중이면 true, 서술형 도안 칸이면 'pattern'
 */
export function matchShortcut(e: KeyLike, mac: boolean, typing: boolean | 'pattern'): Shortcut | null {
  const mod = mac ? e.metaKey : e.ctrlKey;
  for (const s of SHORTCUTS) {
    if (s.browser) continue;
    if (typing && !s.inInput && !(typing === 'pattern' && s.inPattern)) continue;
    if (!!s.mod !== mod || !!s.alt !== e.altKey) continue;
    if (s.key ? e.key === s.key : (e.code === s.code || !!s.codes?.includes(e.code)) && (s.anyShift || !!s.shift === e.shiftKey)) return s;
  }
  return null;
}
