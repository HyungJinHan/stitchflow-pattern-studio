import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createUserStore, type UserStore } from './users';

const row = { id: 'u1', username: 'tester', password_hash: 'x', must_change_password: false, password_changed_at: new Date(0).toISOString(), failed_attempts: 0, locked_until: null as string | null };
let db = { ...row };

// Supabase 대신: 조건(eq)이 모두 맞는 순간에만 고치는 한 줄짜리 표
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => {
      let patch: object | null = null;
      const where: [string, unknown][] = [];
      const run = async () => {
        await new Promise((r) => setTimeout(r, Math.random() * 3));
        const hit = where.every(([k, v]) => (db as Record<string, unknown>)[k] === v);
        if (hit && patch) Object.assign(db, patch);
        return hit;
      };
      const q = {
        select: () => q,
        update: (p: object) => ((patch = p), q),
        eq: (k: string, v: unknown) => (where.push([k, v]), q),
        maybeSingle: async () => ({ data: (await run()) ? { ...db } : null, error: null }),
        then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => run().then((hit) => ({ data: hit ? [{ id: db.id }] : [], error: null })).then(ok, no),
      };
      return q;
    },
  }),
}));

describe.each(['file', 'supabase'] as const)('로그인 시도 세기 (%s)', (kind) => {
  let dir: string;
  let store: UserStore;
  let id: string;
  beforeEach(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'users-'));
    db = { ...row };
    store = createUserStore(kind === 'file' ? { dataDir: dir } : { supabaseUrl: 'http://x', supabaseServiceKey: 'k' });
    id = kind === 'file' ? (await store.upsertWithPassword('tester', 'x')).user.id : 'u1';
  });
  afterEach(() => {
    vi.useRealTimers();
    rmSync(dir, { recursive: true, force: true });
  });
  const claim = () => store.claimAttempt(id, 5, 60_000);

  it('5번까지 받고 6번째부터 잠긴다', async () => {
    for (let i = 0; i < 5; i++) expect(await claim()).toBeNull();
    expect(await claim()).toBeGreaterThan(Date.now());
  });
  it('한꺼번에 30번 와도 5번만 받는다', async () => {
    const got = await Promise.all(Array.from({ length: 30 }, claim));
    expect(got.filter((x) => x === null)).toHaveLength(5);
  });
  it('맞으면 처음부터 다시 센다', async () => {
    for (let i = 0; i < 4; i++) await claim();
    await store.clearFailures(id);
    for (let i = 0; i < 5; i++) expect(await claim()).toBeNull();
  });
  it('잠금이 풀리면 다시 5번', async () => {
    for (let i = 0; i < 5; i++) await claim();
    const later = Date.now() + 61_000;
    vi.spyOn(Date, 'now').mockReturnValue(later);
    for (let i = 0; i < 5; i++) expect(await claim()).toBeNull();
    expect(await claim()).toBe(later + 60_000);
    vi.restoreAllMocks();
  });
});
