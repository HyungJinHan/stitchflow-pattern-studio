import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { TipLayer } from '@/components/common/TipLayer';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { ConfirmProvider } from '@/components/ui/confirm';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('title'), description: t('description'), robots: { index: false, follow: false } };
}

// 안드로이드: 자판이 올라오면 화면 높이를 줄인다 (서술형 도안 입력 줄이 자판 위에 남게)
export const viewport: Viewport = { width: 'device-width', initialScale: 1, interactiveWidget: 'resizes-content' };

// 테마 깜빡임 방지: 하이드레이션 전에 저장된 테마 적용
const themeScript = `try{var t=localStorage.getItem('stitchflow:theme');if(t)document.documentElement.dataset.theme=t;}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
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
