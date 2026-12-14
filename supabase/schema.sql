-- RMCアプリのデータベース（Supabase）
-- Supabaseの SQL Editor に貼り付けて実行する。何度流しても壊れない書き方にしてある。
-- 自分のデータは自分だけが読み書きできる。募集だけは、ログインした人みんなが見られる。

-- ① お気に入りの授業 -------------------------------------------------
create table if not exists public.favorites (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  lesson_id  text        not null,
  course_id  text        not null default '',
  title      text        not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- ② 日報・月報 -------------------------------------------------------
-- kind: nippo（RMCの日報）/ geppo（RMCの月報）/ bu-nippo（BUの日報）/ bu（BUの面談前シート）
-- key : 日報は "2026-12-14"、月報は "2026-11"
create table if not exists public.reports (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  kind       text        not null check (kind in ('nippo','geppo','bu-nippo','bu')),
  key        text        not null,
  body       text        not null default '',
  data       jsonb       not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, kind, key)
);
create index if not exists reports_user_kind_key_idx on public.reports (user_id, kind, key desc);

-- ③ 作業の募集 -------------------------------------------------------
create table if not exists public.meetups (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  name       text        not null default '',
  starts_at  timestamptz not null,
  minutes    integer     not null default 60,
  place      text        not null default 'メタ空間',
  note       text        not null default '',
  created_at timestamptz not null default now()
);
create index if not exists meetups_starts_at_idx on public.meetups (starts_at);

-- ④ 募集に「行く」を押した人 ------------------------------------------
create table if not exists public.meetup_joins (
  meetup_id  uuid        not null references public.meetups(id) on delete cascade,
  user_id    uuid        not null references auth.users(id) on delete cascade,
  name       text        not null default '',
  created_at timestamptz not null default now(),
  primary key (meetup_id, user_id)
);

-- RLS（だれが読み書きできるか）----------------------------------------
alter table public.favorites    enable row level security;
alter table public.reports      enable row level security;
alter table public.meetups      enable row level security;
alter table public.meetup_joins enable row level security;

drop policy if exists "favorites are mine" on public.favorites;
create policy "favorites are mine" on public.favorites
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "reports are mine" on public.reports;
create policy "reports are mine" on public.reports
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 募集は、ログインした人みんなが読める。書き換え・取り消しは立てた本人だけ
drop policy if exists "meetups readable by members" on public.meetups;
create policy "meetups readable by members" on public.meetups
  for select to authenticated using (true);

drop policy if exists "meetups written by owner" on public.meetups;
create policy "meetups written by owner" on public.meetups
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "meetups updated by owner" on public.meetups;
create policy "meetups updated by owner" on public.meetups
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "meetups deleted by owner" on public.meetups;
create policy "meetups deleted by owner" on public.meetups
  for delete to authenticated using (auth.uid() = user_id);

-- 参加も、みんなが見られる（何人来るか分かるように）。足し引きは自分の分だけ
drop policy if exists "joins readable by members" on public.meetup_joins;
create policy "joins readable by members" on public.meetup_joins
  for select to authenticated using (true);

drop policy if exists "joins added by self" on public.meetup_joins;
create policy "joins added by self" on public.meetup_joins
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "joins removed by self" on public.meetup_joins;
create policy "joins removed by self" on public.meetup_joins
  for delete to authenticated using (auth.uid() = user_id);

-- 更新日時を自動で入れる -----------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists reports_touch on public.reports;
create trigger reports_touch before update on public.reports
  for each row execute function public.touch_updated_at();
