/**
 * 비동기 작업을 한 번에 하나씩만 돌린다. 돌고 있는 중에 또 부르면 앞의 것이 끝난 뒤에 이어서 돈다.
 * 저장 중에 다시 저장(Ctrl/⌘+S)을 눌러도 요청이 겹쳐 나가지 않게 — 응답 순서가 뒤바뀌어
 * 서버에 예전 내용이 남는 일을 막는다. 앞의 작업이 실패해도 다음 작업은 돈다.
 */
export function oneAtATime<T>(fn: () => Promise<T>): () => Promise<T> {
  let last: Promise<unknown> = Promise.resolve();
  return () => {
    const next = last.then(fn, fn);
    last = next.catch(() => undefined);
    return next;
  };
}
