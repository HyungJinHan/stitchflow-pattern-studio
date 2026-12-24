-- 공방 사이트 설정 (monique.co.kr) — 공방 사진 · 글 · 공개 작품 순서를 관리 페이지에서 고친다
-- Supabase 대시보드 → SQL Editor 에 붙여 넣고 Run. 0003 다음에 실행한다.
-- 기존 작품(projects) · 계정(users) · 내 기호(custom_symbols) 표는 건드리지 않는다.
-- 이 표가 없어도 공방 사이트는 지금 글 그대로 보인다 (관리 페이지의 저장만 안 된다).

create table if not exists public.shop_site (
  -- 한 줄만 쓴다
  key         text primary key check (key = 'site'),
  -- 글 · 공방 사진 목록(이름 · 설명 · 보일 곳) · 공개 작품 순서 (앱의 ShopSite 그대로)
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);

-- updated_at 자동 갱신 (0001 의 함수를 같이 쓴다)
drop trigger if exists shop_site_touch on public.shop_site;
create trigger shop_site_touch before update on public.shop_site
for each row execute function public.touch_updated_at();

-- RLS: 정책 없음 → anon/authenticated 키로는 접근 불가. 서버만 service_role 로 접근한다.
alter table public.shop_site enable row level security;

-- 공방 사진 파일은 작품 사진과 같은 저장소(버킷)의 shop/ 폴더에 둔다 (따로 만들 것 없음)
