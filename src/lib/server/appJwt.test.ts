import { createVerify, generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { appJwt, normalizePem } from './appJwt';

describe('appJwt — GitHub App 인증 JWT', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pem = privateKey.export({ type: 'pkcs1', format: 'pem' }).toString();

  it('RS256 으로 서명하고 iss · iat · exp 를 넣는다', () => {
    const jwt = appJwt('12345', pem, 1_000_000);
    const [h, p, s] = jwt.split('.');
    expect(JSON.parse(Buffer.from(h, 'base64url').toString())).toEqual({ alg: 'RS256', typ: 'JWT' });
    expect(JSON.parse(Buffer.from(p, 'base64url').toString())).toEqual({ iat: 999_940, exp: 1_000_540, iss: '12345' });
    const ok = createVerify('RSA-SHA256').update(`${h}.${p}`).verify(publicKey, Buffer.from(s, 'base64url'));
    expect(ok).toBe(true);
  });

  it('줄바꿈이 \\n 글자로 들어온 키도 받는다', () => {
    const escaped = pem.replace(/\n/g, '\\n');
    expect(normalizePem(escaped)).toBe(pem);
    expect(() => appJwt('1', escaped)).not.toThrow();
  });
});
