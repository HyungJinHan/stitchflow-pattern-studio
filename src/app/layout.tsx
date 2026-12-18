import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { TipLayer } from '@/components/common/TipLayer';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { ConfirmProvider } from '@/components/ui/confirm';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { SITE_URL } from '@/lib/site';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  // 검색에는 소개 화면만 (about/page.tsx 가 index 로 바꾼다) — 나머지는 로그인해야 보이는 곳
  return { metadataBase: new URL(SITE_URL), title: t('title'), description: t('description'), robots: { index: false, follow: false } };
}

// 안드로이드: 자판이 올라오면 화면 높이를 줄인다 (서술형 도안 입력 줄이 자판 위에 남게)
export const viewport: Viewport = { width: 'device-width', initialScale: 1, interactiveWidget: 'resizes-content' };

// 테마 깜빡임 방지: 하이드레이션 전에 저장된 테마 적용
// 고른 적이 없으면 기기의 다크 모드 설정을 따른다 (고르면 그 값을 이 브라우저에 기억)
const themeScript = `try{var t=localStorage.getItem('stitchflow:theme');if(!t&&matchMedia('(prefers-color-scheme: dark)').matches)t='dark';if(t)document.documentElement.dataset.theme=t;}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    // 소개 화면은 «체험해 보기 ↓» 를 부드럽게 내려가도록 smooth — 화면 이동(뒤로 가기 등) 때는 Next.js 가 끈다
    <html lang={locale} suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <TooltipProvider disableHoverableContent>
            <ConfirmProvider>{children}</ConfirmProvider>
          </TooltipProvider>
          <TipLayer />
          <OfflineBanner />
          <Toaster position="bottom-right" duration={2400} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
