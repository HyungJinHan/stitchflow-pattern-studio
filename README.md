# 🧶 뜨개노트

> 저장소 이름: `stitchflow-pattern-studio`

**글로 적은 코바늘 도안(서술형 도안)을 기호 도안으로 그려 주고, 콧수를 단마다 검사해 주는 웹앱입니다.**
«1단: 짧은뜨기 6코 (6코)» 처럼 한 줄에 한 단씩 적으면 오른쪽에 JIS · 한국식 기호 도안이 바로 그려지고, 틀린 단은 줄 옆에 ⚠ 로 알려 줍니다.

![뜨개노트 편집 화면: 왼쪽 서술형 도안, 오른쪽 기호 도안](docs/images/studio.png)

- [사용자 안내](#사용자-안내)
  - [할 수 있는 일](#할-수-있는-일) · [화면 둘러보기](#화면-둘러보기) · [서술형 도안 쓰는 법](#서술형-도안-쓰는-법) · [휴대폰에서](#휴대폰에서)
- [개발자 안내](#개발자-안내)
  - [기술 스택](#기술-스택) · [로컬 실행](#로컬-실행) · [폴더 구조](#폴더-구조) · [다국어](#다국어-next-intl) · [브랜치 · 릴리스](#브랜치--릴리스) · [배포](#배포-무료)

---

## 사용자 안내

### 할 수 있는 일

| | |
| --- | --- |
| ✏️ **글로 쓰면 도식으로** | 서술형 도안을 적으면 원형 · 타원 · 사각 · 평면(왕복뜨기) 기호 도안이 바로 그려집니다. 기둥 사슬 · 빼뜨기 마무리 · 나선뜨기도 실제 뜨개 순서대로 그립니다. |
| ✅ **콧수 검사** | 적은 콧수 «(18코)» 와 앱이 센 콧수, 이전 단을 빠짐없이 떴는지를 단마다 확인합니다. |
| 🧩 **파츠로 나눠 관리** | 머리 · 귀 · 다리처럼 파츠를 나누고 수량을 적습니다. 두 다리를 이어 몸통을 시작하는 «다리 잇기» 도 됩니다. |
| 🖱️ **도식에서 바로 고치기** | 기호를 끌어다 놓아 바꾸고, 코 사이에 끼워 넣고, 새 단을 추가합니다. 고친 내용은 글에도 반영됩니다. |
| 🎨 **실 색 칠하기** | 코 · 단 단위로 색을 칠해 배색을 미리 봅니다. |
| 🖨️ **인쇄 · 내려받기** | 모든 파츠를 한 장에 모은 인쇄용 도안, PNG · PDF · SVG 저장. |
| 📷 **작품 정리** | 완성 사진과 함께 작품 목록을 카드로 모아 보고, 이름으로 찾습니다. |
| 💬 **문의** | 앱 안에서 바로 문의 · 버그를 남기고 답변을 확인합니다. |

### 화면 둘러보기

**작품 목록** · 작품마다 도안 미리보기, 파츠 · 단 수 · 마지막 콧수가 카드로 정리됩니다.

![작품 목록 화면](docs/images/gallery.png)

**콧수 검사** · 틀린 단은 줄 옆과 상태줄에 ⚠ 로 나옵니다. «⚠ 확인 N건 ›» 을 누르면 확인할 줄로 차례로 옮겨 갑니다. 아래는 두 다리(18코씩)를 사슬 3코로 이은 몸통 1단을 40코로 잘못 적은 예입니다.

![콧수가 틀린 줄을 표시한 화면](docs/images/check.png)

**넣기 메뉴** · 시작 줄, 자주 쓰는 표현(반복 · 뒷이랑 · 기둥포함 · 한 코에), 코 이름을 골라 커서 자리에 넣습니다.

![넣기 메뉴를 연 화면](docs/images/insert.png)

**실 색 칠하기** · «실 색상» 을 켜고 코나 단 번호를 누르면 색이 칠해집니다.

![단마다 색을 칠한 코스터 도안](docs/images/color.png)

**작성법 매뉴얼** · 헤더의 도움말이나 📖 버튼으로 엽니다. 예시의 «+ 넣기» 를 누르면 도안에 바로 들어갑니다.

![작성법 매뉴얼 창](docs/images/guide.png)

### 서술형 도안 쓰는 법

한 줄에 한 단씩 적고, 맨 앞에 «시작:» 줄을 둡니다. 끝의 «(N코)» 는 그 단의 콧수로, 앱이 계산한 콧수와 비교합니다. (아래 «←» 오른쪽은 설명입니다.)

```
시작: 매직링                          ← 나선뜨기 · «시작: 원형뜨기» 는 빼뜨기 마무리 · «시작: 사슬 10코»
1단: 짧은뜨기 6코 (6코)
2단: 늘리기 6번 (12코)
3단: (짧은뜨기 1, 늘리기 1) x 6 (18코)   ← 반복은 괄호 + x 횟수
4~8단: 짧은뜨기 18코 (18코)             ← 같은 단 여러 번
9단: 뒷이랑 짧은뜨기 18코 (18코)
10단: × 6, ∧ 6 (12코)                   ← 기호로 적어도 됩니다
# 메모: 여기서 솜 넣기                  ← # 로 시작하면 메모 줄
```

- 단 시작의 **기둥 사슬**과 단 끝의 **빼뜨기**는 적지 않습니다. 앱이 코 높이에 맞춰 알아서 그립니다 (기둥을 첫 코로 세는 도안은 «기둥포함»).
- 구슬 · 팝콘 · 걸어뜨기 · 조개 · 피코 · 건너뛰기, «한 코에», 일본식 책 이름(«1길 긴뜨기» 등)도 읽습니다.
- 도안이 비어 있으면 **«어떻게 시작할까요?»** 카드에서 원형 · 인형 머리 · 타원 · 사각 · 평면 · 다리 잇기 중 하나로 시작할 수 있습니다.
- 자세한 규칙과 경고 문구의 뜻은 앱 안 **작성법 매뉴얼**에 예시와 함께 있습니다.

### 휴대폰에서

화면 아래 **글 · 도식 · 작품** 탭으로 나눠 봅니다. 글을 쓰는 동안에는 자판 위에 «( ) x · × · ∨ · ∧» 기호 줄이 나오고, «넣기» 는 아래에서 올라오는 판으로 열립니다.

<p>
  <img src="docs/images/mobile-text.png" alt="휴대폰 글 탭" width="300" />
  <img src="docs/images/mobile-chart.png" alt="휴대폰 도식 탭" width="300" />
</p>

---

## 개발자 안내

### 기술 스택

| 영역 | 사용 |
| --- | --- |
| 프레임워크 | Next.js 16 (App Router, `proxy.ts`) · React 19 · TypeScript (strict) |
| UI | Tailwind CSS · shadcn/ui (Radix) · CSS Modules · sonner |
| 다국어 | next-intl (URL 라우팅 없이 쿠키로 언어 선택) |
| DB / 사진 | Supabase 무료 플랜 (Postgres + Storage) · 환경변수가 없으면 `.data/` 파일 저장 |
| 배포 | Vercel Hobby (무료) + Vercel Cron |
| 검증 | zod (API 입력) · Vitest (도메인 로직 단위 테스트) |
| CI | GitHub Actions (타입 체크 → 테스트 → 빌드), 배포 시 태그 · 릴리스 자동 생성 |

### 로컬 실행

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
| `CRON_SECRET` | Vercel Cron 호출 확인 |

### 폴더 구조

```
src/
├─ app/                    # 라우트 (페이지 + API)
│  ├─ page.tsx             # 작품 목록
│  ├─ projects/[id]/       # 작품 편집 화면
│  ├─ login/ · account/    # 로그인 · 비밀번호 변경
│  └─ api/                 # projects · issues · health · config · auth
├─ proxy.ts                # 접근 제어 (Next 16 의 middleware)
├─ components/
│  ├─ studio/              # 편집 화면 조립 (Studio, Header, 도식 도구, 인쇄)
│  ├─ editor/              # 파츠 · 서술형 도안 입력란 · 넣기 메뉴 · 기호 판
│  ├─ chart/               # 기호 도안 SVG
│  ├─ dialogs/             # 작성법 · 인쇄 · 반복 줄이기 · 문의 · 사진
│  └─ common/              # 말풍선(TipLayer) · 카피라이트 등
├─ i18n/ · messages/       # next-intl 설정 · 언어별 문구 (ko.json)
├─ hooks/                  # 저장소 · 실행 취소 · 단축키 · 테마
└─ lib/
   ├─ crochet/             # ★ 뜨개 도메인 로직 (UI · 서버와 무관한 순수 함수, 테스트 대상)
   │  ├─ parser.ts         #   서술형 → 구조
   │  ├─ validate.ts       #   콧수 검사
   │  ├─ layout.ts · track.ts  # 기호 배치 · 원/타원/사각 기하
   │  ├─ serialize.ts · edit.ts · compact.ts  # 구조 → 글, 도식 편집, 반복 줄이기
   │  └─ guide.ts          #   작성법 매뉴얼 (예시는 guide.test.ts 가 파서로 검사)
   ├─ server/              # 서버 전용 (저장소, GitHub, 세션)
   └─ client/              # 브라우저 전용 도우미
supabase/migrations/       # DB 스키마 SQL
```

다른 공예(예: 대바늘)는 `lib/crochet/` 와 같은 모듈을 `lib/<craft>/` 로 나란히 추가합니다.

### 다국어 (next-intl)

- 문구는 `src/messages/<언어>.json` 에 있고, 컴포넌트는 `useTranslations('네임스페이스')` 로 씁니다.
- 언어는 쿠키 `stitchflow-locale` 로 고르며 기본은 `ko` 입니다 (`src/i18n/config.ts`).
- 언어를 늘릴 때는 `LOCALES` 에 추가하고 `ko.json` 과 같은 키로 새 파일을 만듭니다. `src/i18n/messages.test.ts` 가 키가 빠졌는지 검사합니다.
- 아직 일부 화면 문구와 매뉴얼 · 기호 이름 · 파서 경고는 코드 안에 한국어로 남아 있습니다 (차례로 옮기는 중).

### 브랜치 · 릴리스

- 작업은 `feature/*` · `fix/*` · `docs/*` · `chore/*` 브랜치 → `develop` 으로 PR (squash 병합).
- 배포는 `develop` → `main` PR (merge 병합). `main` 에 들어가면 Actions 가 버전 태그와 GitHub 릴리스를 만들고 `develop` 을 `main` 에 맞춥니다.
- 버전은 `package.json` 과 `src/lib/releases.ts`(앱 «새 소식» 창) 에 함께 적습니다.
- Vercel 은 `main` 만 배포합니다 (`vercel.json`).

<details>
<summary><b>배포 (무료) · 로그인 · 계정</b> — Supabase · GitHub 봇 · Vercel 설정 순서</summary>

### 배포 (무료)

#### 1. Supabase (DB + 사진)

1. https://supabase.com 에서 새 프로젝트 생성 (Free)
2. **SQL Editor** 에 `supabase/migrations/0001_init.sql`, `0002_users.sql` 내용을 차례로 붙여 넣고 Run
3. **Project Settings → API** 에서 `Project URL`, `service_role` 키 복사

> 테이블은 RLS 로 잠겨 있고 정책이 없어서 공개 anon 키로는 접근할 수 없습니다. 서버(API 라우트)만 service_role 키로 접근합니다.
> 무료 플랜은 7일간 요청이 없으면 일시정지되는데, Vercel Cron 이 매일 `/api/health` 를 호출해 방지합니다.

#### 2. GitHub 봇 (문의 등록용, 선택)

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

#### 3. Vercel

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

### 로그인 · 계정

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

</details>
