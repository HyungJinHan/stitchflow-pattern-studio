import { describe, expect, it } from 'vitest';
import { isMac, keysOf, matchShortcut, shortcutText, SHORTCUTS } from './shortcuts';

const ev = (o: Partial<{ key: string; code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }>) => ({
  key: '',
  code: '',
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...o,
});
const byId = (id: string) => SHORTCUTS.find((s) => s.id === id)!;

describe('단축키', () => {
  it('맥은 ⌘, 그 밖은 Ctrl', () => {
    expect(isMac('MacIntel')).toBe(true);
    expect(isMac('Win32')).toBe(false);
    expect(keysOf(byId('save'), true)).toEqual(['⌘', 'S']);
    expect(keysOf(byId('save'), false)).toEqual(['Ctrl', 'S']);
    expect(keysOf(byId('revert'), true)).toEqual(['⌥', '⌘', 'Z']);
    expect(keysOf(byId('revert'), false)).toEqual(['Ctrl', 'Alt', 'Z']);
    expect(keysOf(byId('help'), false)).toEqual(['?']);
    expect(byId('help').hint).toBe('Shift + /');
  });

  it('저장: Ctrl+S (윈도우) · ⌘S (맥), 글을 쓰는 중에도', () => {
    expect(matchShortcut(ev({ code: 'KeyS', ctrlKey: true }), false, true)?.id).toBe('save');
    expect(matchShortcut(ev({ code: 'KeyS', metaKey: true }), true, false)?.id).toBe('save');
    expect(matchShortcut(ev({ code: 'KeyS', metaKey: true }), false, false)).toBeNull();
    expect(matchShortcut(ev({ code: 'KeyS' }), false, false)).toBeNull();
  });

  it('되돌리기: Ctrl+Alt+Z · ⌘⌥Z (맥 Option 키는 key 가 바뀌어도 code 로)', () => {
    expect(matchShortcut(ev({ code: 'KeyZ', key: 'Ω', metaKey: true, altKey: true }), true, true)?.id).toBe('revert');
    // 그냥 Ctrl+Z 는 글 쓰기 되돌리기라 가로채지 않는다
    expect(matchShortcut(ev({ code: 'KeyZ', ctrlKey: true }), false, true)).toBeNull();
  });

  it('실행 취소 Ctrl+Z · 다시 실행 Ctrl+Shift+Z — 도안 글칸에서도 앱 기록, 다른 입력칸은 브라우저에 맡긴다', () => {
    expect(matchShortcut(ev({ code: 'KeyZ', ctrlKey: true }), false, false)?.id).toBe('undo');
    expect(matchShortcut(ev({ code: 'KeyZ', ctrlKey: true, shiftKey: true }), false, false)?.id).toBe('redo');
    expect(matchShortcut(ev({ code: 'KeyZ', metaKey: true }), true, false)?.id).toBe('undo');
    expect(matchShortcut(ev({ code: 'KeyZ', ctrlKey: true, shiftKey: true }), false, true)).toBeNull();
    expect(matchShortcut(ev({ code: 'KeyZ', ctrlKey: true }), false, 'pattern')?.id).toBe('undo');
    expect(matchShortcut(ev({ code: 'KeyZ', metaKey: true, shiftKey: true }), true, 'pattern')?.id).toBe('redo');
    // 도안 글칸에서 ? 는 글자 그대로
    expect(matchShortcut(ev({ key: '?', code: 'Slash', shiftKey: true }), false, 'pattern')).toBeNull();
    // ⌥ 를 함께 누르면 저장 상태로 되돌리기
    expect(matchShortcut(ev({ code: 'KeyZ', metaKey: true, altKey: true }), true, false)?.id).toBe('revert');
    expect(keysOf(byId('redo'), true)).toEqual(['⇧', '⌘', 'Z']);
    expect(keysOf(byId('redo'), false)).toEqual(['Ctrl', 'Shift', 'Z']);
  });

  it('? 는 글을 쓰는 중이 아닐 때만', () => {
    expect(matchShortcut(ev({ key: '?', code: 'Slash', shiftKey: true }), false, false)?.id).toBe('help');
    expect(matchShortcut(ev({ key: '?', code: 'Slash', shiftKey: true }), false, true)).toBeNull();
  });

  it('인쇄(Ctrl+P)는 브라우저 인쇄 대신 인쇄 설정 창을 연다 — 글을 쓰는 중에도', () => {
    expect(matchShortcut(ev({ code: 'KeyP', ctrlKey: true }), false, true)?.id).toBe('print');
    expect(matchShortcut(ev({ code: 'KeyP', metaKey: true }), true, false)?.id).toBe('print');
  });

  it('말풍선 · 메뉴용 한 줄 표기: 윈도우는 Ctrl+…, 맥은 ⌥⌘…', () => {
    expect(shortcutText('revert', false)).toBe('Ctrl+Alt+Z');
    expect(shortcutText('revert', true)).toBe('⌥⌘Z');
    expect(shortcutText('save', false)).toBe('Ctrl+S');
    expect(shortcutText('save', true)).toBe('⌘S');
    expect(shortcutText('print', true)).toBe('⌘P');
    expect(shortcutText('help', true)).toBe('Shift + /');
    expect(shortcutText('zoomIn', false)).toBe('Ctrl + +');
    expect(shortcutText('zoomOut', false)).toBe('Ctrl + -');
    expect(shortcutText('zoomFit', false)).toBe('Ctrl+0');
    expect(shortcutText('zoomWheel', false)).toBe('Ctrl + 휠');
    expect(shortcutText('zoomWheel', true)).toBe('⌘ + 휠');
  });
});
