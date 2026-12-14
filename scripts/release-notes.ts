/**
 * GitHub 릴리스 본문 출력: npm run release:notes -- 1.0.0  (버전을 빼면 최신)
 * 원본은 src/lib/releases.ts — 앱 안 «새 소식»과 같은 내용.
 */
import { findRelease, LATEST_RELEASE, releaseMarkdown } from '../src/lib/releases';

const arg = process.argv[2];
const r = arg ? findRelease(arg) : LATEST_RELEASE;
if (!r) {
  console.error(`릴리스 노트에 ${arg} 버전이 없습니다 (src/lib/releases.ts).`);
  process.exit(1);
}
process.stdout.write(releaseMarkdown(r));
