-- 개인 계정 (로그인 · 비밀번호 변경)
-- Supabase 대시보드 → SQL Editor 에 붙여 넣고 Run. 0001 다음에 실행한다.

create table if not exists public.users (
  id                    uuid primary key default gen_random_uuid(),
  username              text not null unique check (username ~ '^[a-z0-9_.-]{3,40}$'),
  -- 비밀번호 원문은 저장하지 않는다. scrypt 해시만 (형식: scrypt$N$r$p$salt$hash)
  password_hash         text not null,
  -- true 면 로그인 직후 비밀번호 변경 화면으로 보낸다 (처음 발급 · 재발급)
  must_change_password  boolean not null default true,
  -- 비밀번호를 바꾼 시각: 세션 쿠키에 함께 담아, 바꾸면 이전 세션이 모두 무효가 된다
  password_changed_at   timestamptz not null default now(),
  failed_attempts       int not null default 0,
  locked_until          timestamptz,
  created_at            timestamptz not null default now()
);

-- RLS: 정책 없음 → anon/authenticated 키로는 접근 불가. 서버만 service_role 로 접근한다.
alter table public.users enable row level security;
