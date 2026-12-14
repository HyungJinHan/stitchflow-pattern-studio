/**
 * 계정 만들기 / 임시 비밀번호 재발급
 *
 *   npm run user:create -- <아이디>
 *
 * - 무작위 임시 비밀번호를 만들어 해시만 DB 에 저장하고, 원문은 이 터미널에 한 번만 보여 준다.
 * - 그 계정은 첫 로그인 때 비밀번호 변경 화면으로 보내진다.
 * - 이미 있는 아이디면 임시 비밀번호를 새로 발급한다(잊어버렸을 때) — 기존 로그인은 모두 끊긴다.
 * - .env.local 에 Supabase 값이 있으면 Supabase, 없으면 .data/users.json(로컬 개발용)에 저장한다.
 */
import { generatePassword, hashPassword } from '../src/lib/auth/password';
import { createUserStore, normalizeUsername, USERNAME_RE } from '../src/lib/auth/users';

async function main() {
  const raw = process.argv[2];
  if (!raw) {
    console.error('사용법: npm run user:create -- <아이디>');
    process.exit(1);
  }
  const username = normalizeUsername(raw);
  if (!USERNAME_RE.test(username)) {
    console.error('아이디는 영문 소문자 · 숫자 · _ . - 로 3~40자여야 합니다.');
    process.exit(1);
  }

  const store = createUserStore({
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  const password = generatePassword();
  const { created } = await store.upsertWithPassword(username, await hashPassword(password));

  const where = store.kind === 'supabase' ? 'Supabase (users 표)' : '로컬 파일 (.data/users.json)';
  console.log('');
  console.log(`  ${created ? '✅ 계정을 만들었습니다' : '🔁 임시 비밀번호를 새로 발급했습니다'} — 저장 위치: ${where}`);
  console.log('');
  console.log(`  아이디         ${username}`);
  console.log(`  임시 비밀번호  ${password}`);
  console.log('');
  console.log('  ⚠️ 이 비밀번호는 지금 한 번만 보입니다. 로그인하면 바로 새 비밀번호로 바꾸게 됩니다.');
  console.log('');
}

main().catch((e) => {
  console.error('실패:', e instanceof Error ? e.message : e);
  if (String(e?.message ?? e).includes('users')) {
    console.error('Supabase 에 users 표가 없으면 supabase/migrations/0002_users.sql 을 SQL Editor 에서 먼저 실행해 주세요.');
  }
  process.exit(1);
});
