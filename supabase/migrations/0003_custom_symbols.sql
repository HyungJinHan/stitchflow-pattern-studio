-- 내 기호 (조합 기호) — 기호 목록에 없는 뜨기를 직접 만들어 모든 작품에서 쓴다
-- Supabase 대시보드 → SQL Editor 에 붙여 넣고 Run. 0002 다음에 실행한다.
-- 기존 작품(projects) · 계정(users) 표는 건드리지 않는다.

create table if not exists public.custom_symbols (
  -- 앱이 만드는 id («u_» + 영문 소문자 · 숫자)
  id          text primary key check (id ~ '^u_[a-z0-9]{6,32}$'),
  -- 이름 · 짧은 이름 · 조각 · 콧수 · 분류 (앱의 CustomSymbol 그대로)
  data        jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists custom_symbols_created_at_idx on public.custom_symbols (created_at);

-- updated_at 자동 갱신 (0001 의 함수를 같이 쓴다)
drop trigger if exists custom_symbols_touch on public.custom_symbols;
create trigger custom_symbols_touch before update on public.custom_symbols
for each row execute function public.touch_updated_at();

-- RLS: 정책 없음 → anon/authenticated 키로는 접근 불가. 서버만 service_role 로 접근한다.
alter table public.custom_symbols enable row level security;
