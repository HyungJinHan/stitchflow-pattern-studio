/**
 * 공방 사이트의 낮 · 밤 — 한국 시각으로 저녁 7시부터 아침 7시까지가 밤이다.
 * 보는 사람의 컴퓨터 시간대가 달라도 공방이 있는 한국 시각을 따른다.
 */
export type ShopModeName = 'day' | 'night';

/** 해 · 달 버튼으로 고른 것을 기억하는 자리 — «night:1766700000000» (고른 모습:언제까지) */
export const SHOP_MODE_KEY = 'monic:shop-mode';

const HOUR = 3_600_000;
const KST = 9 * HOUR;

/** 그 시각의 낮 · 밤 */
export function modeAt(now: number): ShopModeName {
  const hour = new Date(now + KST).getUTCHours();
  return hour >= 19 || hour < 7 ? 'night' : 'day';
}

/** 다음에 낮 · 밤이 바뀌는 시각 (아침 7시 또는 저녁 7시) */
export function nextChange(now: number): number {
  const half = 12 * HOUR;
  const offset = KST - 7 * HOUR;
  return (Math.floor((now + offset) / half) + 1) * half - offset;
}

/** 버튼으로 고른 것을 적는 글 — 다음 7시까지만 지킨다 */
export const pickMode = (mode: ShopModeName, now: number) => `${mode}:${nextChange(now)}`;

/** 지금 보일 모습 — 고른 것이 아직 살아 있으면 그것, 아니면 시각대로 */
export function currentMode(saved: string | null, now: number): ShopModeName {
  const [mode, until] = (saved ?? '').split(':');
  return (mode === 'day' || mode === 'night') && now < Number(until) ? mode : modeAt(now);
}

/** 화면이 그려지기 전에 도는 글 — currentMode 와 같은 셈 (shopMode.test.ts 가 둘을 견준다) */
export const shopModeScript = `(function(){var n=Date.now(),h=new Date(n+${KST}).getUTCHours(),m=h>=19||h<7?'night':'day';try{var s=(sessionStorage.getItem('${SHOP_MODE_KEY}')||'').split(':');if((s[0]==='day'||s[0]==='night')&&n<Number(s[1]))m=s[0]}catch(e){}document.documentElement.dataset.shop=m})()`;
