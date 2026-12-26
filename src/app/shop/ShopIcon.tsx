import { iconArt } from '@/lib/shopIcons';

/** 「만드는 것」 그림 하나 — 크기 · 색은 className(width · height · color)이 정한다 */
export function ShopIcon({ icon, className }: { icon: string; className?: string }) {
  const art = iconArt(icon);
  if (!art) {
    // 직접 올린 그림: 모양만 쓰고 색은 공방 색으로 칠한다
    const mask = `url("${icon}") center / contain no-repeat`;
    return <span className={className} style={{ display: 'inline-block', background: 'currentColor', mask, WebkitMask: mask }} aria-hidden />;
  }
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      dangerouslySetInnerHTML={{ __html: art.svg }}
    />
  );
}
