[개발자 안내](../README.md#개발자-안내) › **브랜치 · 릴리스**

# 브랜치 · 릴리스

- 작업은 `feature/*` · `fix/*` · `docs/*` · `chore/*` 브랜치 → `develop` 으로 PR (squash 병합).
- 배포는 `develop` → `main` PR (merge 병합). `main` 에 들어가면 Actions 가 버전 태그와 GitHub 릴리스를 만들고 `develop` 을 `main` 에 맞춥니다.
- 버전은 `package.json` 과 `src/lib/releases.ts`(앱 «새 소식» 창) 에 함께 적습니다.
- Vercel 은 `main` 만 배포합니다 (`vercel.json`).

---

[← 문서 목차](../README.md) · [← 다국어 (next-intl)](04-i18n.md) · [배포 (무료) →](06-deploy.md)
