/**
 * 이 기기(브라우저)에 보기 설정을 저장하는 도우미.
 * 저장이 막힌 브라우저(일부 시크릿 창 · 저장 공간 가득 참 · 사이트 데이터 차단)에서도
 * 오류 없이 넘어가서, 버튼은 그대로 동작하고 설정만 이번 한 번 쓰인다.
 */
export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** JSON 으로 저장한 값. 없거나 깨졌으면 null — 모양 검사는 부르는 쪽에서 */
export function readStoredJson(key: string): unknown {
  const raw = readStored(key);
  if (raw == null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* 저장 못 해도 화면은 바뀐다 */
  }
}

export function writeStoredJson(key: string, value: unknown): void {
  writeStored(key, JSON.stringify(value));
}
