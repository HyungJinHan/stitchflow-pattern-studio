'use client';

import { useEffect, useRef, useState } from 'react';
import { SHOP } from '@/lib/site';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

const OWNER = 'HyungJinHan';
/** GitHub 공개 아바타 (프로필 사진을 바꾸면 따라 바뀜) — 사용자 번호 주소라 이름이 바뀌어도 유지된다. s=40: 작은 크기로 받기 */
const AVATAR = 'https://avatars.githubusercontent.com/u/104360734?s=40&v=4';
/** 함께하는 곳 «모닉손뜨개» — 워터마크 털실 공을 흰 배경 원형 아이콘으로 (public/brand/monic.png) */
const PARTNER = { icon: '/brand/monic.png', href: SHOP.instagram };

/** 눌러서 이동하는 이름 — 점선 밑줄 (올리면 실선) */
const LINK = 'underline decoration-dotted decoration-from-font underline-offset-[3px] group-hover:decoration-solid';

/** 새 창으로 열리는 링크 표시 */
function Out() {
  return (
    <span aria-hidden className="text-[10px] leading-none opacity-70">
      ↗
    </span>
  );
}

/**
 * «(아바타) © 2026 HyungJinHan × (털실) 모닉손뜨개» — GitHub 아래쪽 표기처럼, 협업 표기는 × 로 잇는다. 연도는 지금 날짜에서 읽어 해마다 저절로 바뀐다.
 * (서버에서 그린 연도와 브라우저 연도가 새해 자정 무렵 다를 수 있어 hydration 경고를 끈다)
 * 아바타를 못 불러오면(GitHub 장애 · 차단) 자리째 숨긴다.
 * 눌러서 이동하는 이름은 점선 밑줄 + ↗ 로 링크임을 보인다 (새 창으로 열림).
 */
export function Copyright({ className }: { className?: string }) {
  const t = useTranslations('copyright');
  const [avatarOk, setAvatarOk] = useState(true);
  const img = useRef<HTMLImageElement>(null);
  // 서버에서 그린 <img> 는 React 가 onError 를 붙이기 전에 이미 실패했을 수 있어 처음에 한 번 확인한다
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setAvatarOk(false);
  }, []);
  return (
    <footer className={cn('flex items-center justify-center gap-1.5 py-5 text-xs text-muted-foreground', className)}>
      {avatarOk && (
        // 바깥 이미지 한 장이라 next/image 최적화(원격 도메인 설정) 없이 그냥 img
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={img}
          src={AVATAR}
          alt=""
          width={16}
          height={16}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="size-4 rounded-full border border-border"
          onError={() => setAvatarOk(false)}
        />
      )}
      <span>
        © <span suppressHydrationWarning>{new Date().getFullYear()}</span>{' '}
        <a
          href={`https://github.com/${OWNER}`}
          target="_blank"
          rel="noreferrer"
          className="group inline-flex items-center gap-0.5 text-muted-foreground no-underline hover:text-foreground"
          data-tip={t('githubTip')}
        >
          <span className={LINK}>{OWNER}</span>
          <Out />
        </a>
      </span>
      <span aria-hidden className="text-muted-foreground/70">
        ×
      </span>
      <a
        href={PARTNER.href}
        target="_blank"
        rel="noreferrer"
        className="group flex items-center gap-1.5 text-muted-foreground no-underline hover:text-foreground"
        data-tip={t('partnerTip', { name: t('partner') })}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PARTNER.icon} alt="" width={16} height={16} className="size-4 rounded-full border border-border bg-white" />
        <span className="inline-flex items-center gap-0.5">
          <span className={LINK}>{t('partner')}</span>
          <Out />
        </span>
      </a>
    </footer>
  );
}
