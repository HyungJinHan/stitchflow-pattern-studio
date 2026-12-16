import { describe, expect, it } from 'vitest';
import { checkNewPassword, DUMMY_HASH, generatePassword, hashPassword, verifyPassword } from './password';

describe('password', () => {
  it('해시는 원문을 담지 않고, 같은 비밀번호만 통과한다', async () => {
    const h = await hashPassword('correct horse battery');
    expect(h).not.toContain('correct');
    expect(await verifyPassword('correct horse battery', h)).toBe(true);
    expect(await verifyPassword('wrong', h)).toBe(false);
  });

  it('같은 비밀번호도 매번 다른 해시 (salt)', async () => {
    expect(await hashPassword('abcdefghijk')).not.toBe(await hashPassword('abcdefghijk'));
  });

  it('더미 해시는 어떤 비밀번호도 통과시키지 않는다', async () => {
    expect(await verifyPassword('', DUMMY_HASH)).toBe(false);
    expect(await verifyPassword('anything', DUMMY_HASH)).toBe(false);
  });

  it('임시 비밀번호는 4×4 묶음이고 매번 다르다', () => {
    const a = generatePassword();
    expect(a).toMatch(/^[A-Za-z2-9]{4}(-[A-Za-z2-9]{4}){3}$/);
    expect(a).not.toBe(generatePassword());
  });

  it('새 비밀번호 규칙', () => {
    const ctx = { username: 'tester01', current: 'Abcd-Efgh-Jkmn-Pqrs' };
    expect(checkNewPassword('short', ctx)).toBe('tooShort');
    expect(checkNewPassword('Abcd-Efgh-Jkmn-Pqrs', ctx)).toBe('sameAsCurrent');
    expect(checkNewPassword('my-tester01-pw', ctx)).toBe('hasUsername');
    expect(checkNewPassword('aaaaaaaaaaaa', ctx)).toBe('repeated');
    expect(checkNewPassword('뜨개질은 즐거워 2026', ctx)).toBeNull();
  });
});
