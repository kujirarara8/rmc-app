-- きせかえのお店を足したときの差分（2026-12-16）
-- Supabaseの管理画面 → SQL Editor に貼って実行する。1回だけでよい。
--
-- これを実行すると、アプリの「お店の管理」画面から売り物を変えられるようになる。
-- 実行するまでは、お店は kisekae-data.js に書いた内容のまま動く（こわれない）。

-- 売る服。品ぞろえは秘密ではないので、みんなが読める。
create table if not exists public.shop_items (
  id         text primary key,                      -- Space の服のID
  label      text not null,                         -- 画面に出す名前
  folder     text not null,                         -- 絵のフォルダ
  price      integer not null default 0,            -- ねだん（ポイント）
  on_sale    boolean not null default true,         -- 売るかどうか
  sort       integer not null default 0,            -- 並び順（小さいほど前）
  updated_at timestamptz not null default now()
);
alter table public.shop_items enable row level security;

-- お店を変えられる人。ここに入っている人だけが書ける。
create table if not exists public.shop_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.shop_admins enable row level security;

-- 読むのはみんな（ログインしていなくてもよい）
drop policy if exists "shop readable" on public.shop_items;
create policy "shop readable" on public.shop_items
  for select using (true);

-- 書けるのは管理者だけ
drop policy if exists "shop written by admin" on public.shop_items;
create policy "shop written by admin" on public.shop_items
  for all to authenticated
  using      (exists (select 1 from public.shop_admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.shop_admins a where a.user_id = auth.uid()));

-- 自分が管理者かどうかは、自分だけ見える
drop policy if exists "admins see themselves" on public.shop_admins;
create policy "admins see themselves" on public.shop_admins
  for select to authenticated using (user_id = auth.uid());

-- 表に触れる権限（これが無いと、上のきまりまで届かない）
grant select on public.shop_items to anon, authenticated;
grant insert, update, delete on public.shop_items to authenticated;
grant select on public.shop_admins to authenticated;


-- ───────────────────────────────────────────────────────────────
-- ここから下は、自分を管理者にする1行。
-- アプリで「お店の管理」画面（#shopadmin）を開くと自分のIDが出るので、
-- それを貼ってから実行する。
--
-- insert into public.shop_admins (user_id)
-- values ('ここに自分のID') on conflict do nothing;
-- ───────────────────────────────────────────────────────────────
