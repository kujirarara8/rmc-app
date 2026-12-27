-- 90日ロードマップ：3つの質問の答えと「できた」の印の置き場（2026-12-27）
-- Supabaseの SQL Editor に貼って実行する。何度流しても壊れない書き方にしてある。
-- いまある表・点数・日報には何も触らない。

-- ① ひとり1行 ----------------------------------------------------------
create table if not exists public.roadmaps (
  user_id    uuid        primary key references auth.users(id) on delete cascade,
  data       jsonb       not null check (jsonb_typeof(data) = 'object' and length(data::text) < 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.roadmaps enable row level security;
revoke all on public.roadmaps from anon;
grant select, insert, update on public.roadmaps to authenticated;

-- 読むのも書くのも本人だけ
drop policy if exists "my roadmap"        on public.roadmaps;
drop policy if exists "start my roadmap"  on public.roadmaps;
drop policy if exists "change my roadmap" on public.roadmaps;
create policy "my roadmap" on public.roadmaps
  for select to authenticated using (user_id = auth.uid());
create policy "start my roadmap" on public.roadmaps
  for insert to authenticated with check (user_id = auth.uid());
create policy "change my roadmap" on public.roadmaps
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ② 管理者（shop_admins に入っている人）だけが見る、始めた人の一覧 ----------
-- 返すのは 名前・始めた日・できた数・「相談したい」の印だけ。書いた文は返さない。
-- 管理者でない人が呼んでも、0行しか返らない。
create or replace function public.road_overview()
returns table (name text, started text, done integer, asking text)
language sql stable security definer set search_path = public, auth as $$
  select coalesce(u.raw_user_meta_data->'custom_claims'->>'global_name',
                  u.raw_user_meta_data->>'full_name',
                  u.raw_user_meta_data->>'name', 'RMC生'),
         left(r.data->>'start', 10),
         case when jsonb_typeof(r.data->'done') = 'object'
              then (select count(*)::int from jsonb_object_keys(r.data->'done')) else 0 end,
         case when jsonb_typeof(r.data->'ask') = 'object'
              then (select left(e.key, 100) from jsonb_each_text(r.data->'ask') e order by e.value desc limit 1) end
    from auth.users u
    left join public.roadmaps r on r.user_id = u.id
   where exists (select 1 from public.shop_admins a where a.user_id = auth.uid())
   order by 2 desc nulls last, 1
$$;
revoke execute on function public.road_overview() from public, anon;
grant  execute on function public.road_overview() to authenticated;
