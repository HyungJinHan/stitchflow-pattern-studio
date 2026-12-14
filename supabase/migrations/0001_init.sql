-- StitchFlow 초기 스키마
-- Supabase 대시보드 → SQL Editor 에 붙여 넣고 Run.

-- 작품(프로젝트): 파츠 목록 등 도안 데이터는 jsonb 한 덩어리로 저장한다.
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 100),
  data        jsonb not null,
  photo_path  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists projects_updated_at_idx on public.projects (updated_at desc);

-- updated_at 자동 갱신
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before update on public.projects
for each row execute function public.touch_updated_at();

-- RLS: 정책을 하나도 만들지 않아 anon/authenticated 키로는 접근 불가.
-- 서버(Next.js API)만 service_role 키로 접근한다.
alter table public.projects enable row level security;

-- 완성 사진 버킷 (비공개, 서버가 서명 URL 발급)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
