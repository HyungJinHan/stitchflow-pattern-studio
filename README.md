# 🧶 뜨개노트

> 저장소 이름: `stitchflow-pattern-studio`

서술형 뜨개 도안을 **기호 도안(JIS/한국식)** 으로 변환·검증·편집하는 개인용 도안 스튜디오.

- 서술형 입력 → 기호 도안 자동 생성 (원형 / 타원형 / 사각 / 평면 왕복뜨기)
- 실제 뜨개 규칙 반영
  - 단 시작 **기둥 사슬**: 코 높이에 맞춰 자동 (짧은 1 · 긴 2 · 한길긴 3 · 두길긴 4), 12시 이음선에 세로 정렬
  - 단 끝 **빼뜨기 마무리**: 마지막 코 → 첫 코(기둥 사슬 꼭대기) 연결. 나선뜨기 모드 지원
  - 원형 시작 줄이 단 마무리를 정함: `시작: 매직링` = **나선뜨기**(기둥 사슬·빼뜨기 없이 이어 뜸, 달팽이 도식), `시작: 원형뜨기` = **빼뜨기 마무리**
  - 기둥 사슬·빼뜨기는 **콧수에서 제외**
  - 예외 `기둥포함`: `기둥포함 한길긴뜨기 11 (12코)` = 기둥 1코 + 한길긴뜨기 11코. 기둥을 첫 코로 세고, 첫 코 자리(12시 이음선)에 세로 사슬로 그림
  - 평면: 홀수 단 ←(기둥 사슬 오른쪽), 짝수 단 →(왼쪽)
  - 각 코는 떠 들어가는 **이전 단 코 바로 위**에 배치 (늘리기 ∨ 는 한 코에서 벌어지고, 줄이기 ∧ 는 두 코를 모음)
- 콧수 검증: 적힌 콧수 vs 계산, 이전 단 코를 다 떴는지 / 초과했는지
- 도안 편집: 기호 끌어놓기(교체) · 코 사이 끼워넣기 · 새 단 추가 · 클릭 순환 · 우클릭 삭제 · 실 색상
- **메인 = 전체 작품 정리 화면**: 작품 카드(완성 사진 또는 도안 미리보기 · 파츠 목록 · 단 수 · 조각 수 · 콧수 경고), 검색 · 정렬, 전체 요약 숫자
- 작품/파츠 관리, 완성 사진, 인쇄용 종합 도안, 도안 저장(PNG · PDF · SVG), 라이트/다크 모드
- **GitHub Issues 연동**: 앱에서 문의/버그/기능 요청을 이 저장소 이슈로 등록

## 기술 스택

| 영역 | 사용 |
| --- | --- |
| 프레임워크 | Next.js 16 (App Router) · React 19 · TypeScript (strict) |
| DB / 사진 | Supabase 무료 플랜 (Postgres + Storage) |
| 배포 | Vercel Hobby (무료) + Vercel Cron |
| 검증 | zod (API 입력) · Vitest (도메인 로직 단위 테스트) |
| CI | GitHub Actions (타입체크 → 테스트 → 빌드) |

## 폴더 구조

```
src/
├─ app/                    # 라우트 (페이지 + API)
│  ├─ page.tsx             # 메인: 전체 작품 정리 화면
│  ├─ projects/[id]/       # 작품 편집 스튜디오
│  ├─ login/               # 로그인
│  ├─ account/password/    # 비밀번호 변경 (첫 로그인 시 강제)
│  └─ api/
│     ├─ projects/         # 작품 CRUD, [id]/photo 사진
│     ├─ issues/           # GitHub Issues 조회/등록
│     ├─ health/           # DB 상태 + Supabase 휴면 방지 (Cron)
│     ├─ config/           # 클라이언트용 기능 설정 상태
│     └─ auth/             # login / logout / password / me
├─ proxy.ts                # 접근 제어 (Next 16의 middleware)
├─ components/
│  ├─ chart/               # 기호 도안 SVG (ChartCanvas, StitchGlyph)
│  ├─ editor/              # 파츠 패널, 서술형 입력, 기호 팔레트
│  ├─ dialogs/             # GitHub 문의, 완성 사진
│  └─ studio/              # 화면 조립 (Studio, Header, PrintSheet)
├─ hooks/                  # useProjectStore(자동 저장), useTheme, useToast
└─ lib/
   ├─ crochet/             # ★ 뜨개 도메인 로직 (UI·서버와 무관한 순수 함수)
   │  ├─ stitches.ts       #   기호 카탈로그 (높이·소비/생산 코 수)
   │  ├─ parser.ts         #   서술형 → 구조
   │  ├─ validate.ts       #   콧수 검증
   │  ├─ layout.ts         #   기호 배치 계산
   │  ├─ track.ts          #   원/타원/사각 기하
   │  ├─ serialize.ts      #   구조 → 서술형 (반복 묶기)
   │  └─ edit.ts           #   편집 연산
   ├─ server/              # 서버 전용 (env, 저장소, GitHub, 세션)
   ├─ client/              # 브라우저 → API 클라이언트
   └─ schemas.ts           # zod 스키마
supabase/migrations/       # DB 스키마 SQL
```

다른 공예(예: 대바늘)를 추가할 때는 `lib/crochet/` 와 같은 모듈을 `lib/<craft>/` 로 나란히 추가한다.

## 로컬 실행

Node.js 20 이상 필요.

```bash
cd ~/Desktop/Repository
git clone https://github.com/HyungJinHan/stitchflow-pattern-studio.git
cd stitchflow-pattern-studio
npm install
npm run dev
```

→ http://localhost:4310

환경변수가 하나도 없어도 동작합니다. 이때 작품과 계정은 `.data/` 폴더에 파일로 저장되고, 화면 상단에 `로컬 파일 저장` 배지가 표시됩니다.
처음에는 로그인할 계정이 없으므로 아래 명령으로 만듭니다 (임시 비밀번호가 터미널에 한 번 표시됨).

```bash
npm run user:create -- <아이디>
```
Supabase / GitHub 를 연결하려면 `.env.example` 을 `.env.local` 로 복사해 값을 채운 뒤 `npm run dev` 를 다시 실행합니다.

```bash
npm test          # 단위 테스트
npm run lint      # 타입 체크
npm run build     # 프로덕션 빌드
```

## 서술형 도안 문법

```
시작: 매직링                       # 나선뜨기 · 또는  시작: 원형뜨기 (빼뜨기 마무리) · 시작: 사슬 10코
1단: 짧은뜨기 6코 (6코)            # (N코) = 기대 콧수 → 검증
2단: 늘리기 6번 (12코)
3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)
4~8단: 짧은뜨기 18코               # 범위 단
9단: 뒷이랑 짧은뜨기 18코          # 이랑뜨기
10단: [짧은뜨기 1, 줄이기 1] 6회 반복 = 12코
*한길긴뜨기 3, 사슬 2* x 4         # 단 안의 사슬(모서리 공간)
# 메모 줄은 무시
```

지원 기호: 사슬, 빼뜨기, 짧은뜨기, 긴뜨기, 한길긴뜨기, 두길긴뜨기, 늘리기, 3코 늘리기, 줄이기(모아뜨기), 긴뜨기/한길긴뜨기 늘리기·줄이기.

## 배포 (무료)

### 1. Supabase (DB + 사진)

1. https://supabase.com 에서 새 프로젝트 생성 (Free)
2. **SQL Editor** 에 `supabase/migrations/0001_init.sql`, `0002_users.sql` 내용을 차례로 붙여 넣고 Run
3. **Project Settings → API** 에서 `Project URL`, `service_role` 키 복사

> 테이블은 RLS 로 잠겨 있고 정책이 없어서 공개 anon 키로는 접근할 수 없습니다. 서버(API 라우트)만 service_role 키로 접근합니다.
> 무료 플랜은 7일간 요청이 없으면 일시정지되는데, Vercel Cron 이 매일 `/api/health` 를 호출해 방지합니다.

### 2. GitHub 봇 (문의 등록용, 선택)

앱 사용자의 문의 · 답글을 **봇 이름(`<앱 이름>[bot]`)** 으로 올려, GitHub 에서 직접 쓴 개발자 답변과 이름만으로 나뉘게 합니다.

1. GitHub → Settings → Developer settings → **GitHub Apps** → New GitHub App
   - GitHub App name: 예) `stitchflow-note` (영문 · 전 세계에서 겹치지 않는 이름. 글쓴이는 `stitchflow-note[bot]` 으로 보임)
   - Homepage URL: 배포 주소
   - Webhook: **Active 체크 해제**
   - Repository permissions → **Issues: Read and write** (Metadata: Read 는 자동)
   - Where can this GitHub App be installed: **Only on this account**
2. 만든 뒤 화면 위쪽 **App ID** 를 적어 두고, 아래 **Generate a private key** → `.pem` 파일이 내려받아짐
3. 왼쪽 **Install App** → 내 계정 Install → **Only select repositories** → `stitchflow-pattern-studio`
4. 환경변수 `GITHUB_APP_ID` = App ID, `GITHUB_APP_PRIVATE_KEY` = `.pem` 파일 내용 전체

봇 대신 개인 토큰도 됩니다(글이 토큰 주인 이름으로 올라가고 끝에 «뜨개노트 앱에서 등록됨» 표시): Settings → Developer settings → **Fine-grained tokens** → 저장소 `stitchflow-pattern-studio` 만, **Issues: Read and write** → `GITHUB_TOKEN`.

둘 다 없으면 앱이 내용이 채워진 "새 이슈" 페이지를 열어 주고, GitHub 에서 직접 제출하는 방식으로 동작합니다.

### 3. Vercel

1. https://vercel.com → Add New Project → 이 저장소 Import (Framework: Next.js 자동 인식)
2. Environment Variables 에 `.env.example` 의 값 등록

   | 이름 | 값 |
   | --- | --- |
   | `SUPABASE_URL` | Supabase Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role 키 |
   | `GITHUB_REPO` | `HyungJinHan/stitchflow-pattern-studio` |
   | `GITHUB_APP_ID` | 봇 App ID (2 단계) |
   | `GITHUB_APP_PRIVATE_KEY` | 봇 `.pem` 파일 내용 전체 |
   | `GITHUB_TOKEN` | (봇을 안 쓸 때만) 개인 토큰 |
   | `SESSION_SECRET` | 임의의 긴 문자열 (필수, 16자 이상) |
   | `CRON_SECRET` | 임의의 긴 문자열 |

3. Deploy → 이후 `main` 에 push 할 때마다 자동 배포
   - `main` 만 배포한다 — `vercel.json` 의 `git.deploymentEnabled` 가 `develop` · 작업 브랜치(`feature/**` 등)의 미리보기 배포를 끈다 (무료 플랜의 하루 배포 횟수 · 저장 공간 한도)
   - 권장: Project Settings → Deployment Retention Policy 에서 Canceled · Errored · Pre-Production 보관 기간을 가장 짧게

## 접근 제어

모든 페이지/API 는 **아이디·비밀번호 로그인**이 필요합니다 (`/api/health` 제외). 회원가입 화면은 없고, 계정은 명령으로만 만듭니다.

1. PC 의 `.env.local` 에 Supabase 값(`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`)을 넣고
2. `npm run user:create -- <아이디>` → 무작위 임시 비밀번호가 터미널에 **한 번만** 표시됨
3. 배포된 주소에서 그 아이디/임시 비밀번호로 로그인 → **비밀번호 변경 화면으로 강제 이동**
4. 새 비밀번호를 저장하면 Supabase `users` 표에 해시로 저장되고 바로 사용 가능

- 비밀번호는 원문이 아닌 scrypt 해시로만 저장됩니다.
- 5번 연속 틀리면 15분 동안 잠깁니다.
- 비밀번호를 바꾸면 다른 기기의 기존 로그인은 모두 끊깁니다.
- 비밀번호를 잊으면 같은 명령을 다시 실행해 임시 비밀번호를 새로 발급합니다.
- 세션은 서명된 httpOnly 쿠키(30일)이며 `src/proxy.ts` 와 각 API 에서 함께 검사합니다.
