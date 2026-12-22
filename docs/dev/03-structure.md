[개발자 안내](../README.md#개발자-안내) › **폴더 구조**

# 폴더 구조

```
src/
├─ app/                    # 라우트 (페이지 + API)
│  ├─ page.tsx             # 작품 목록
│  ├─ projects/[id]/       # 작품 편집 화면
│  ├─ login/ · account/    # 로그인 · 비밀번호 변경
│  ├─ shop/                # 공방 사이트(monique.co.kr) — 첫 화면 · 작품 화면 · 404 · 오류, 낮 · 밤 모드
│  └─ api/                 # projects · issues · health · config · auth
├─ proxy.ts                # 접근 제어 · 공방 주소 나누기 (Next 16 의 middleware)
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
   │  ├─ layout/           #   기호 배치: round.ts 원/타원/사각 · flat.ts 평면 · square.ts 사각 모서리 · shared.ts 공통
   │  ├─ track.ts          #   원/타원/사각 기하
   │  ├─ serialize.ts · edit.ts · compact.ts  # 구조 → 글, 도식 편집, 반복 줄이기
   │  └─ guide.ts          #   작성법 매뉴얼 (예시는 guide.test.ts 가 파서로 검사)
   ├─ server/              # 서버 전용 (저장소, GitHub, 세션)
   └─ client/              # 브라우저 전용 도우미
supabase/migrations/       # DB 스키마 SQL
```

다른 공예(예: 대바늘)는 `lib/crochet/` 와 같은 모듈을 `lib/<craft>/` 로 나란히 추가합니다.

---

[← 문서 목차](../README.md) · [← 로컬 실행](02-local.md) · [다국어 (next-intl) →](04-i18n.md)
