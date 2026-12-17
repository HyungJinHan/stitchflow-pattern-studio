import { describe, expect, it } from 'vitest';
import { oneAtATime } from './oneAtATime';

const tick = () => new Promise((r) => setTimeout(r, 5));

describe('oneAtATime', () => {
  it('돌고 있는 중에 다시 부르면 끝난 뒤 차례로 돈다 (겹치지 않는다)', async () => {
    let running = 0;
    let most = 0;
    const order: number[] = [];
    let n = 0;
    const run = oneAtATime(async () => {
      const me = ++n;
      running++;
      most = Math.max(most, running);
      await tick();
      order.push(me);
      running--;
      return me;
    });
    const results = await Promise.all([run(), run(), run()]);
    expect(most).toBe(1);
    expect(order).toEqual([1, 2, 3]);
    expect(results).toEqual([1, 2, 3]);
  });

  it('앞의 작업이 실패해도 다음 작업은 돈다', async () => {
    let calls = 0;
    const run = oneAtATime(async () => {
      calls++;
      await tick();
      if (calls === 1) throw new Error('끊김');
      return calls;
    });
    const first = run();
    const second = run();
    await expect(first).rejects.toThrow('끊김');
    await expect(second).resolves.toBe(2);
  });
});
