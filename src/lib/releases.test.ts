import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';
import { findRelease, LATEST_RELEASE, RELEASES, releaseMarkdown } from './releases';

const num = (v: string) => v.split('.').map(Number);
const newer = (a: string, b: string) => {
  const [x, y] = [num(a), num(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};

describe('릴리스 노트', () => {
  it('버전은 x.y.z, 날짜는 YYYY-MM-DD, 최신이 맨 앞 · 겹치지 않음', () => {
    RELEASES.forEach((r) => {
      expect(r.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(r.sections.every((s) => s.items.length > 0)).toBe(true);
    });
    for (let i = 1; i < RELEASES.length; i++) expect(newer(RELEASES[i - 1].version, RELEASES[i].version)).toBe(true);
    expect(LATEST_RELEASE).toBe(RELEASES[0]);
  });

  it('GitHub 본문 마크다운: 제목 · 구역 · 굵은 앞머리', () => {
    const md = releaseMarkdown(findRelease('v1.0.0')!);
    expect(md.startsWith('## v1.0.0 — 뜨개노트 첫 정식 버전\n')).toBe(true);
    expect(md).toContain('### ✨ 할 수 있는 것');
    expect(md).toContain('### 🐛 고친 것');
    expect(md).toContain('- **글로 쓰면 도안으로:** «1단');
    expect(md).toContain('- 다크 모드와 휴대폰 화면을 지원해요.');
  });

  it('package.json 버전 = 최신 릴리스 노트 (버전만 올리고 노트를 빠뜨리지 않게)', () => {
    expect(pkg.version).toBe(LATEST_RELEASE.version);
  });
});
