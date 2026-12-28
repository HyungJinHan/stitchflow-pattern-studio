import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// 계정 저장소. 운영은 Supabase users 표, 로컬 개발은 .data/users.json.
// 설정을 인자로 받으므로 서버 코드와 사용자 생성 스크립트(scripts/) 양쪽에서 쓴다.

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  mustChangePassword: boolean;
  /** 비밀번호를 바꾼 시각 (ms) — 세션 쿠키의 버전 */
  passwordChangedAt: number;
  failedAttempts: number;
  lockedUntil: number | null;
}

export interface UserStore {
  readonly kind: 'supabase' | 'file';
  findByUsername(username: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  /** 없으면 만들고, 있으면 비밀번호를 새로 발급한다 (변경 강제 · 잠금 해제) */
  upsertWithPassword(username: string, passwordHash: string): Promise<{ user: User; created: boolean }>;
  setPassword(id: string, passwordHash: string): Promise<User>;
  /**
   * 로그인 시도 1번을 센다 (비밀번호를 맞춰 보기 전에). lockAfter 번째 시도에서 잠그고, 그 시도까지는 받아 준다.
   * 이미 잠겼으면 세지 않고 풀리는 시각을 돌려준다. 맞으면 clearFailures 로 0 으로 되돌린다.
   */
  claimAttempt(id: string, lockAfter: number, lockMs: number): Promise<number | null>;
  clearFailures(id: string): Promise<void>;
}

export interface UserStoreConfig {
  supabaseUrl?: string;
  supabaseServiceKey?: string;
  dataDir?: string;
}

export function createUserStore(cfg: UserStoreConfig): UserStore {
  return cfg.supabaseUrl && cfg.supabaseServiceKey
    ? new SupabaseUserStore(cfg.supabaseUrl, cfg.supabaseServiceKey)
    : new FileUserStore(cfg.dataDir ?? path.join(process.cwd(), '.data'));
}

/** 시도를 1번 더 센 값 — 잠겨 있으면 null. 잠금이 풀렸으면 처음부터 다시 센다 */
function nextAttempt(u: Pick<User, 'failedAttempts' | 'lockedUntil'>, lockAfter: number, lockMs: number, now = Date.now()) {
  if (u.lockedUntil && u.lockedUntil > now) return null;
  const failedAttempts = (u.lockedUntil ? 0 : u.failedAttempts) + 1;
  return { failedAttempts, lockedUntil: failedAttempts >= lockAfter ? now + lockMs : null };
}

export function normalizeUsername(u: string): string {
  return u.trim().toLowerCase();
}

export const USERNAME_RE = /^[a-z0-9_.-]{3,40}$/;

// ───────────────────────── Supabase ─────────────────────────

interface Row {
  id: string;
  username: string;
  password_hash: string;
  must_change_password: boolean;
  password_changed_at: string;
  failed_attempts: number;
  locked_until: string | null;
}

const fromRow = (r: Row): User => ({
  id: r.id,
  username: r.username,
  passwordHash: r.password_hash,
  mustChangePassword: r.must_change_password,
  passwordChangedAt: new Date(r.password_changed_at).getTime(),
  failedAttempts: r.failed_attempts,
  lockedUntil: r.locked_until ? new Date(r.locked_until).getTime() : null,
});

class SupabaseUserStore implements UserStore {
  readonly kind = 'supabase' as const;
  private db: SupabaseClient;

  constructor(url: string, key: string) {
    this.db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }

  private async one(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<User | null> {
    const { data, error } = await q;
    if (error) throw error;
    return data ? fromRow(data as Row) : null;
  }

  findByUsername(username: string) {
    return this.one(this.db.from('users').select('*').eq('username', normalizeUsername(username)).maybeSingle());
  }

  findById(id: string) {
    return this.one(this.db.from('users').select('*').eq('id', id).maybeSingle());
  }

  async upsertWithPassword(username: string, passwordHash: string) {
    const existing = await this.findByUsername(username);
    const values = {
      password_hash: passwordHash,
      must_change_password: true,
      password_changed_at: new Date().toISOString(),
      failed_attempts: 0,
      locked_until: null,
    };
    const q = existing
      ? this.db.from('users').update(values).eq('id', existing.id).select('*').single()
      : this.db.from('users').insert({ username: normalizeUsername(username), ...values }).select('*').single();
    const user = await this.one(q);
    return { user: user!, created: !existing };
  }

  async setPassword(id: string, passwordHash: string) {
    const user = await this.one(
      this.db
        .from('users')
        .update({
          password_hash: passwordHash,
          must_change_password: false,
          password_changed_at: new Date().toISOString(),
          failed_attempts: 0,
          locked_until: null,
        })
        .eq('id', id)
        .select('*')
        .single(),
    );
    return user!;
  }

  async claimAttempt(id: string, lockAfter: number, lockMs: number) {
    // 읽은 횟수가 그대로일 때만 올린다 — 동시에 온 시도 중 하나만 성공하고 나머지는 다시 읽는다
    for (let i = 0; i < 20; i++) {
      const u = await this.findById(id);
      if (!u) return null;
      const next = nextAttempt(u, lockAfter, lockMs);
      if (!next) return u.lockedUntil;
      const { data, error } = await this.db
        .from('users')
        .update({ failed_attempts: next.failedAttempts, locked_until: next.lockedUntil && new Date(next.lockedUntil).toISOString() })
        .eq('id', id)
        .eq('failed_attempts', u.failedAttempts)
        .select('id');
      if (error) throw error;
      if (data.length > 0) return null;
    }
    throw new Error('로그인 시도를 세지 못했습니다.');
  }

  async clearFailures(id: string) {
    const { error } = await this.db.from('users').update({ failed_attempts: 0, locked_until: null }).eq('id', id);
    if (error) throw error;
  }
}

// ───────────────────────── 로컬 파일 ─────────────────────────

class FileUserStore implements UserStore {
  readonly kind = 'file' as const;
  private file: string;
  /** 고치기는 한 번에 하나씩 (동시에 읽고 쓰면 앞의 것이 사라진다) */
  private last: Promise<unknown> = Promise.resolve();

  constructor(dir: string) {
    this.file = path.join(dir, 'users.json');
  }

  private async load(): Promise<User[]> {
    try {
      return JSON.parse(await fs.readFile(this.file, 'utf8')) as User[];
    } catch {
      return [];
    }
  }

  private async save(users: User[]) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    await fs.writeFile(`${this.file}.tmp`, JSON.stringify(users, null, 2), { mode: 0o600 });
    await fs.rename(`${this.file}.tmp`, this.file);
  }

  private mutate(id: string, fn: (u: User) => void): Promise<User> {
    const run = this.last.then(() => this.change(id, fn));
    this.last = run.catch(() => undefined);
    return run;
  }

  private async change(id: string, fn: (u: User) => void): Promise<User> {
    const users = await this.load();
    const u = users.find((x) => x.id === id);
    if (!u) throw new Error('사용자를 찾을 수 없습니다.');
    fn(u);
    await this.save(users);
    return u;
  }

  async findByUsername(username: string) {
    return (await this.load()).find((u) => u.username === normalizeUsername(username)) ?? null;
  }

  async findById(id: string) {
    return (await this.load()).find((u) => u.id === id) ?? null;
  }

  async upsertWithPassword(username: string, passwordHash: string) {
    const users = await this.load();
    let user = users.find((u) => u.username === normalizeUsername(username));
    const created = !user;
    if (!user) {
      user = {
        id: randomUUID(),
        username: normalizeUsername(username),
        passwordHash,
        mustChangePassword: true,
        passwordChangedAt: Date.now(),
        failedAttempts: 0,
        lockedUntil: null,
      };
      users.push(user);
    } else {
      Object.assign(user, { passwordHash, mustChangePassword: true, passwordChangedAt: Date.now(), failedAttempts: 0, lockedUntil: null });
    }
    await this.save(users);
    return { user, created };
  }

  setPassword(id: string, passwordHash: string) {
    return this.mutate(id, (u) =>
      Object.assign(u, { passwordHash, mustChangePassword: false, passwordChangedAt: Date.now(), failedAttempts: 0, lockedUntil: null }),
    );
  }

  async claimAttempt(id: string, lockAfter: number, lockMs: number) {
    let locked: number | null = null;
    await this.mutate(id, (u) => {
      const next = nextAttempt(u, lockAfter, lockMs);
      if (next) Object.assign(u, next);
      else locked = u.lockedUntil;
    });
    return locked;
  }

  async clearFailures(id: string) {
    await this.mutate(id, (u) => Object.assign(u, { failedAttempts: 0, lockedUntil: null }));
  }
}
