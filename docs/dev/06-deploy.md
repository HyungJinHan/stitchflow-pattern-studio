[개발자 안내](../README.md#개발자-안내) › **배포 (무료)**

# 배포 (무료)

## 1. Supabase (DB + 사진)

1. https://supabase.com 에서 새 프로젝트 생성 (Free)
2. **SQL Editor** 에 `supabase/migrations/0001_init.sql`, `0002_users.sql`, `0003_custom_symbols.sql`, `0004_shop_site.sql` 내용을 차례로 붙여 넣고 Run
3. **Project Settings → API** 에서 `Project URL`, `service_role` 키 복사

> 테이블은 RLS 로 잠겨 있고 정책이 없어서 공개 anon 키로는 접근할 수 없습니다. 서버(API 라우트)만 service_role 키로 접근합니다.
> 무료 플랜은 7일간 요청이 없으면 일시정지되는데, Vercel Cron 이 매일 `/api/health` 를 호출해 방지합니다.

## 2. GitHub 봇 (문의 등록용, 선택)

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

## 3. Vercel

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
   | `SHOP_ADMIN_USERS` | 공방 관리 페이지에 들어올 뜨개노트 아이디 (쉼표로 여러 개) |
   | `CRON_SECRET` | 임의의 긴 문자열 |

3. Deploy → 이후 `main` 에 push 할 때마다 자동 배포
   - `main` 만 배포한다 — `vercel.json` 의 `git.deploymentEnabled` 가 `develop` · 작업 브랜치(`feature/**` 등)의 미리보기 배포를 끈다 (무료 플랜의 하루 배포 횟수 · 저장 공간 한도)
   - 권장: Project Settings → Deployment Retention Policy 에서 Canceled · Errored · Pre-Production 보관 기간을 가장 짧게

## 4. 도메인 (선택)

지금 주소: **https://stitch.monique.co.kr** (`monique.co.kr` 은 가비아에서 등록, 하위 주소 `stitch` 를 이 앱에 연결). 연결은 Vercel 무료 플랜에서도 됩니다.

공방 사이트 **https://monique.co.kr** (`@` · `www`) 도 같은 Vercel 프로젝트에 연결되어 있습니다. 따로 배포하지 않고, `src/proxy.ts` 가 들어온 주소를 보고 나눕니다.

| 들어온 주소 | 보여 주는 것 |
| --- | --- |
| `monique.co.kr/` | 공방 첫 화면 (`src/app/shop`) |
| `monique.co.kr/works/번호/이름` | 작품 한 장 화면. 없는 작품은 공방 404 화면(상태 404), 이름이 바뀐 주소는 새 주소로 넘김(308) |
| `monique.co.kr` 의 그 밖의 주소 | 뜨개노트(`stitch.monique.co.kr`)의 같은 주소로 넘김 |
| `stitch.monique.co.kr/shop` | 로그인 없이 공방 화면 (로컬 확인용: http://localhost:4310/shop) |

- 공방 주소 목록은 `src/lib/site.ts` 의 `SHOP.hosts` 에 있다. 주소를 바꾸면 여기도 고친다
- `www` ↔ 맨 주소 넘기기는 Vercel Domains 설정에서만 한다 (코드에서도 넘기면 서로 반대로 넘겨 끝없이 돈다)

1. Vercel 프로젝트 → **Settings → Domains → Add Domain** → `stitch.monique.co.kr`
2. 화면에 나온 DNS 값(보통 `CNAME` · 이름 `stitch` · 값 `○○.vercel-dns.com`, 때로 `TXT` · `_vercel` 확인 줄)을 그대로
3. 가비아 → My가비아 → 도메인 관리 → **DNS 관리툴 → DNS 설정** → 레코드 추가 → 저장
4. Vercel 화면이 **Valid Configuration** 이 되고 «Generating SSL Certificate» 가 끝나면 https 로 열린다

- 코드에 사이트 주소를 적어 둔 곳은 없어서 주소를 바꿔도 고칠 코드는 없다. 로그인은 주소마다 따로라 새 주소에서 한 번 다시 로그인한다
- GitHub 봇을 쓰면 봇 설정의 Homepage URL 도 새 주소로 바꿀 수 있다(선택, 동작에는 영향 없음)

---

[← 문서 목차](../README.md) · [← 브랜치 · 릴리스](05-branch-release.md) · [로그인 · 계정 →](07-auth.md)
