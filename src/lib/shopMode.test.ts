import { describe, expect, it } from 'vitest';
import { currentMode, modeAt, nextChange, pickMode, shopModeScript } from './shopMode';

const at = (time: string, day = '2026-12-25') => Date.parse(`${day}T${time}+09:00`);

describe('공방 사이트 낮 · 밤', () => {
  it('한국 시각 저녁 7시부터 아침 7시까지 밤이다', () => {
    for (const [time, mode] of [['06:59:59', 'night'], ['07:00:00', 'day'], ['12:00:00', 'day'], ['18:59:59', 'day'], ['19:00:00', 'night'], ['00:00:00', 'night']] as const) expect(modeAt(at(time)), time).toBe(mode);
  });

  it('다음에 바뀌는 시각은 가까운 7시다', () => {
    expect(nextChange(at('06:59:59'))).toBe(at('07:00:00'));
    expect(nextChange(at('07:00:00'))).toBe(at('19:00:00'));
    expect(nextChange(at('19:00:00'))).toBe(at('07:00:00', '2026-12-26'));
    expect(nextChange(at('00:30:00'))).toBe(at('07:00:00'));
  });

  it('버튼으로 고른 것은 다음 7시까지만 지킨다', () => {
    const saved = pickMode('day', at('20:00:00'));
    expect(currentMode(saved, at('23:00:00'))).toBe('day');
    expect(currentMode(saved, at('19:30:00', '2026-12-26'))).toBe('night');
  });

  it('예전 방식으로 적힌 값과 이상한 값은 시각대로 본다', () => {
    for (const saved of [null, '', 'day', 'day:', 'day:x', 'noon:9999999999999']) expect(currentMode(saved, at('20:00:00')), String(saved)).toBe('night');
  });

  it('그려지기 전에 도는 글도 같은 답을 낸다', () => {
    const run = (saved: string | null, now: number) => {
      const document = { documentElement: { dataset: {} as Record<string, string> } };
      class Clock extends Date {
        static now = () => now;
      }
      new Function('document', 'sessionStorage', 'Date', shopModeScript)(document, { getItem: () => saved }, Clock);
      return document.documentElement.dataset.shop;
    };
    for (let h = 0; h < 24; h++) {
      const now = at(`${String(h).padStart(2, '0')}:00:00`);
      for (const saved of [null, 'day', pickMode('day', now), pickMode('night', now), `day:${now}`]) expect(run(saved, now), `${h}시 ${saved}`).toBe(currentMode(saved, now));
    }
  });
});
