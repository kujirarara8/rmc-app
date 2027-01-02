-- ウィッシュリスト：ひとり1年に1行の置き場（2027-01-02）
-- Supabaseの SQL Editor に貼って実行する。何度流しても壊れない書き方にしてある。
-- いまある表・点数・日報には何も触らない。
create table if not exists public.wishlists (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  year       integer     not null,
  data       jsonb       not null check (jsonb_typeof(data) = 'object' and length(data::text) < 120000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, year)
);

alter table public.wishlists enable row level security;
revoke all on public.wishlists from anon;
grant select, insert, update on public.wishlists to authenticated;

-- 読むのも書くのも本人だけ
drop policy if exists "my wishlist"        on public.wishlists;
drop policy if exists "start my wishlist"  on public.wishlists;
drop policy if exists "change my wishlist" on public.wishlists;
create policy "my wishlist" on public.wishlists
  for select to authenticated using (user_id = auth.uid());
create policy "start my wishlist" on public.wishlists
  for insert to authenticated with check (user_id = auth.uid());
create policy "change my wishlist" on public.wishlists
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
