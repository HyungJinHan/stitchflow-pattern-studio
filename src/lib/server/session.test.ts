import { describe, expect, it } from 'vitest';
import { signSession, verifySession } from './session';

const secret = 'test-secret-test-secret';
const claims = { uid: 'u1', pwv: 1, mustChange: false };

describe('뜨개노트 · 공방 관리 로그인은 따로', () => {
  it('같은 종류끼리만 통과한다', async () => {
    const app = await signSession(secret, claims);
    const shop = await signSession(secret, claims, 'shop1');
    expect(await verifySession(secret, app)).toMatchObject(claims);
    expect(await verifySession(secret, shop, 'shop1')).toMatchObject(claims);
    expect(await verifySession(secret, app, 'shop1')).toBeNull();
    expect(await verifySession(secret, shop)).toBeNull();
  });
  it('종류를 고쳐 쓰면 서명이 맞지 않는다', async () => {
    const shop = await signSession(secret, claims, 'shop1');
    expect(await verifySession(secret, shop.replace('shop1', 'v2'))).toBeNull();
  });
});
