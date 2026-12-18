import { describe, expect, it } from 'vitest';
import { matchShortcut } from './shortcuts';
import { zoomFit, zoomPinch, zoomStep, zoomWheel } from './zoom';

const key = (code: string, o: Partial<{ ctrl: boolean; meta: boolean; shift: boolean }> = {}) => ({
  key: '', code, ctrlKey: !!o.ctrl, metaKey: !!o.meta, altKey: false, shiftKey: !!o.shift,
});

describe('도식 확대 · 축소 단축키', () => {
  it('Ctrl(맥 ⌘) + = / + / - / 0', () => {
    expect(matchShortcut(key('Equal', { ctrl: true }), false, false)?.id).toBe('zoomIn');
    expect(matchShortcut(key('Equal', { ctrl: true, shift: true }), false, false)?.id).toBe('zoomIn');
    expect(matchShortcut(key('NumpadAdd', { meta: true }), true, false)?.id).toBe('zoomIn');
    expect(matchShortcut(key('Minus', { meta: true }), true, 'pattern')?.id).toBe('zoomOut');
    expect(matchShortcut(key('Digit0', { ctrl: true }), false, true)?.id).toBe('zoomFit');
    expect(matchShortcut(key('Equal'), false, false)).toBeNull();
  });

  it('배율은 50% ~ 400%', () => {
    expect(zoomStep(1.4, 1)).toBe(1.6);
    expect(zoomStep(0.5, -1)).toBe(0.5);
    expect(zoomStep(4, 1)).toBe(4);
    expect(zoomWheel(1, -100)).toBeGreaterThan(1);
    expect(zoomWheel(1, 100)).toBeLessThan(1);
    expect(zoomFit(1048, 648, 500, 300)).toBe(2);
  });

  it('두 손가락: 벌린 만큼 키우고 한도 안에서', () => {
    expect(zoomPinch(1, 1.5)).toBe(1.5);
    expect(zoomPinch(1, 0.5)).toBe(0.5);
    expect(zoomPinch(2, 3)).toBe(4);
    expect(zoomPinch(1, 0.1)).toBe(0.5);
    expect(zoomPinch(1.2, 1.03)).toBe(1.25);
  });
});
