[개발자 안내](../README.md#개발자-안내) › **기술 스택**

# 기술 스택

| 영역 | 사용 |
| --- | --- |
| 프레임워크 | Next.js 16 (App Router, `proxy.ts`) · React 19 · TypeScript (strict) |
| UI | Tailwind CSS · shadcn/ui (Radix) · CSS Modules · sonner |
| 다국어 | next-intl (URL 라우팅 없이 쿠키로 언어 선택) |
| DB / 사진 | Supabase 무료 플랜 (Postgres + Storage) · 환경변수가 없으면 `.data/` 파일 저장 |
| 배포 | Vercel Hobby (무료) + Vercel Cron |
| 검증 | zod (API 입력) · Vitest (도메인 로직 단위 테스트) |
| CI | GitHub Actions (타입 체크 → 테스트 → 빌드), 배포 시 태그 · 릴리스 자동 생성 |

---

[← 문서 목차](../README.md) · [로컬 실행 →](02-local.md)
