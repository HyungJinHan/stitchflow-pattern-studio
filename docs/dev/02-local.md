[개발자 안내](../README.md#개발자-안내) › **로컬 실행**

# 로컬 실행

Node.js 20 이상이 필요합니다.

```bash
git clone https://github.com/HyungJinHan/stitchflow-pattern-studio.git
cd stitchflow-pattern-studio
npm install
npm run dev        # → http://localhost:4310
```

환경변수가 하나도 없어도 동작합니다. 이때 작품과 계정은 `.data/` 폴더에 파일로 저장되고, 화면 위에 `로컬 파일 저장` 배지가 보입니다. 처음에는 로그인할 계정이 없으니 아래 명령으로 만듭니다 (임시 비밀번호가 터미널에 한 번만 나옵니다).

```bash
npm run user:create -- <아이디>
```

Supabase · GitHub 를 연결하려면 `.env.example` 을 `.env.local` 로 복사해 값을 채운 뒤 다시 실행합니다. 값은 저장소에 올리지 않습니다.

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 (포트 4310) |
| `npm test` | 단위 테스트 (Vitest, `src/**/*.test.ts`) |
| `npm run lint` | 타입 체크 (`tsc --noEmit`) |
| `npm run build` | 프로덕션 빌드 |
| `npm run release:notes -- <버전>` | 릴리스 노트 미리보기 (`src/lib/releases.ts`) |
| `npm run user:create -- <아이디>` | 계정 만들기 · 임시 비밀번호 재발급 |

환경변수 이름 (값은 `.env.local` · Vercel 에만):

| 이름 | 용도 |
| --- | --- |
| `SUPABASE_URL` · `SUPABASE_SERVICE_ROLE_KEY` | DB · 사진 저장소 (서버 전용, `NEXT_PUBLIC_` 금지) |
| `SUPABASE_PHOTO_BUCKET` | 사진 버킷 이름 (선택) |
| `GITHUB_REPO` · `GITHUB_APP_ID` · `GITHUB_APP_PRIVATE_KEY` | 앱 문의를 이슈로 등록하는 봇 (서버 전용) |
| `GITHUB_TOKEN` | 봇 대신 개인 토큰을 쓸 때만 |
| `SESSION_SECRET` | 로그인 쿠키 서명 (16자 이상) |
| `SHOP_ADMIN_USERS` | 공방 관리 페이지에 들어올 아이디 (쉼표로 여러 개, `AUTH_DISABLED` 면 필요 없음) |
| `CRON_SECRET` | Vercel Cron 호출 확인 |

---

[← 문서 목차](../README.md) · [← 기술 스택](01-stack.md) · [폴더 구조 →](03-structure.md)
