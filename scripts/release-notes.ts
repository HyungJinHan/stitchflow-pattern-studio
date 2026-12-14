/**
 * GitHub 릴리스 본문 출력: npm run release:notes -- 1.0.0  (버전을 빼면 최신)
 * 릴리스 제목만:          npm run release:notes -- 1.0.0 --title
 * 원본은 src/lib/releases.ts — 앱 안 «새 소식»과 같은 내용. .github/workflows/release.yml 이 쓴다.
 */
import { findRelease, LATEST_RELEASE, releaseMarkdown } from '../src/lib/releases';

const args = process.argv.slice(2);
const titleOnly = args.includes('--title');
const version = args.find((a) => !a.startsWith('--'));
const r = version ? findRelease(version) : LATEST_RELEASE;
if (!r) {
  console.error(`릴리스 노트에 ${version} 버전이 없습니다 (src/lib/releases.ts).`);
  process.exit(1);
}
process.stdout.write(titleOnly ? `v${r.version} — ${r.title}\n` : releaseMarkdown(r));
