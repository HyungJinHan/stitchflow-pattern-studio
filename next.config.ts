import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 공방 주소의 /favicon.ico — 검색 로봇은 페이지에 적힌 아이콘과 따로 이 주소도 열어 본다
  async rewrites() {
    return {
      beforeFiles: [{ source: '/favicon.ico', has: [{ type: 'host', value: '(www\\.)?monique\\.co\\.kr' }], destination: '/brand/monic.ico' }],
      afterFiles: [],
      fallback: [],
    };
  },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        // 다른 사이트가 우리 화면을 안에 끼워 넣고 몰래 누르게 하지 못하게
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        // 올린 파일을 사진이 아닌 것으로 읽지 못하게
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ],
};

export default withNextIntl(nextConfig);
