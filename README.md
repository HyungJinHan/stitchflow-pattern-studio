# 🧶 뜨개노트

> 저장소 이름: `stitchflow-pattern-studio`

**글로 적은 코바늘 도안(서술형 도안)을 기호 도안으로 그려 주고, 콧수를 단마다 검사해 주는 웹앱입니다.**
«1단: 짧은뜨기 6코 (6코)» 처럼 한 줄에 한 단씩 적으면 오른쪽에 JIS · 한국식 기호 도안이 바로 그려지고, 틀린 단은 줄 옆에 ⚠ 로 알려 줍니다.

🌐 **사이트**: https://stitch.monique.co.kr (로그인 후 사용)

🧵 **공방 사이트**: https://monique.co.kr (모닉손뜨개 소개 · 작품 모음, 로그인 없이 누구나) · 같은 앱이 주소를 보고 공방 화면을 보여 줍니다

![뜨개노트 편집 화면: 왼쪽 서술형 도안, 오른쪽 기호 도안](docs/images/studio.png)

전체 문서 목록은 [docs/](docs/README.md) 에 있습니다.

## 사용자 안내

| 문서 | 내용 |
| --- | --- |
| [할 수 있는 일](docs/user/01-features.md) | 앱으로 할 수 있는 일 한눈에 보기 |
| [화면 둘러보기](docs/user/02-screens.md) | 작품 목록 · 콧수 검사 · 넣기 · 실 색 · 작성법 화면 |
| [서술형 도안 쓰는 법](docs/user/03-writing.md) | 서술형 도안 문법과 예시 |
| [휴대폰에서](docs/user/04-mobile.md) | 휴대폰 탭 화면 |

## 개발자 안내

| 문서 | 내용 |
| --- | --- |
| [기술 스택](docs/dev/01-stack.md) | 프레임워크 · UI · DB · 배포 · CI |
| [로컬 실행](docs/dev/02-local.md) | 설치 · 실행 · 명령 · 환경변수 |
| [폴더 구조](docs/dev/03-structure.md) | src 폴더 구조 |
| [다국어 (next-intl)](docs/dev/04-i18n.md) | next-intl 문구 파일 · 언어 늘리기 |
| [브랜치 · 릴리스](docs/dev/05-branch-release.md) | 브랜치 전략 · 릴리스 |
| [배포 (무료)](docs/dev/06-deploy.md) | Supabase · GitHub 봇 · Vercel 무료 배포 |
| [로그인 · 계정](docs/dev/07-auth.md) | 로그인 · 계정 만들기 |

### 빠르게 실행하기

Node.js 20 이상이 필요합니다.

```bash
git clone https://github.com/HyungJinHan/stitchflow-pattern-studio.git
cd stitchflow-pattern-studio
npm install
npm run dev        # → http://localhost:4310
```

환경변수 없이도 `.data/` 폴더에 저장하며 동작합니다. 계정 만들기와 Supabase 연결은 [로컬 실행](docs/dev/02-local.md)을 보세요.

## 라이선스

All rights reserved. 허락 없이 복제 · 수정 · 배포 · 상업적 이용을 할 수 없습니다. 도안 해석 규칙과 작성법은 모닉손뜨개의 코바늘 도안 지식을 바탕으로 만들었습니다. 자세한 내용은 [LICENSE](LICENSE) 를 보세요.
