/**
 * 로그인 뒤 돌아갈 주소 — 이 사이트 안의 주소만 받는다.
 * 브라우저는 «/\\» 나 탭이 섞인 «/<탭>/» 도 «//» 로 읽어 다른 사이트로 보내므로, 글자를 가려내지 않고 브라우저와 같은 방식으로 풀어 본다.
 */
export function safeNext(next: string | null, origin: string): string {
  if (!next?.startsWith('/')) return '/';
  try {
    const url = new URL(next, origin);
    // 온전한 주소로 돌려준다 — 뒷부분만 떼면 «/.//…» 가 풀리며 다시 «//…» 가 된다
    return url.origin === origin ? url.href : '/';
  } catch {
    return '/';
  }
}
