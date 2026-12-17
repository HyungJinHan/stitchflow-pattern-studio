import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStored, readStoredJson, writeStored, writeStoredJson } from './storage';

function fakeStorage(opts: { throws?: boolean } = {}) {
  const m = new Map<string, string>();
  const fail = () => {
    throw new DOMException('막힘', 'SecurityError');
  };
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (opts.throws ? fail() : (m.get(k) ?? null)),
    setItem: (k: string, v: string) => (opts.throws ? fail() : void m.set(k, v)),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('storage', () => {
  it('쓰고 읽는다', () => {
    fakeStorage();
    writeStored('a', '1');
    writeStoredJson('b', { x: [1] });
    expect(readStored('a')).toBe('1');
    expect(readStoredJson('b')).toEqual({ x: [1] });
    expect(readStored('없음')).toBeNull();
  });

  it('깨진 JSON 은 null', () => {
    fakeStorage();
    writeStored('b', '{망가짐');
    expect(readStoredJson('b')).toBeNull();
  });

  it('저장이 막힌 브라우저에서도 오류 없이 넘어간다', () => {
    fakeStorage({ throws: true });
    expect(() => writeStored('a', '1')).not.toThrow();
    expect(readStored('a')).toBeNull();
    expect(readStoredJson('a')).toBeNull();
  });

  it('localStorage 가 아예 없는 곳(서버)에서도 null', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(readStored('a')).toBeNull();
    expect(() => writeStored('a', '1')).not.toThrow();
  });
});
