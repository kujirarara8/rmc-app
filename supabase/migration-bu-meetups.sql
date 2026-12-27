-- ブライトアップ専用の「いっしょに作業する人を募集」。RMCの meetups とは表ごと分ける（混ざらない）。
-- 2026-12-27。Supabase の SQL Editor で1回流す。何度流しても同じ結果になる。

create table if not exists public.bu_meetups (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  name       text        not null default '',
  starts_at  timestamptz not null,
  minutes    integer     not null default 60,
  place      text        not null default 'メタ空間',
  note       text        not null default '',
  created_at timestamptz not null default now()
);
create index if not exists bu_meetups_starts_at_idx on public.bu_meetups (starts_at);

create table if not exists public.bu_meetup_joins (
  meetup_id  uuid        not null references public.bu_meetups(id) on delete cascade,
  user_id    uuid        not null references auth.users(id) on delete cascade,
  name       text        not null default '',
  created_at timestamptz not null default now(),
  primary key (meetup_id, user_id)
);

alter table public.bu_meetups      enable row level security;
alter table public.bu_meetup_joins enable row level security;

grant select, insert, update, delete on public.bu_meetups      to authenticated;
grant select, insert, update, delete on public.bu_meetup_joins to authenticated;

-- 読むのはログインした人みんな。書く・消すのは自分の分だけ
drop policy if exists "bu meetups readable" on public.bu_meetups;
create policy "bu meetups readable" on public.bu_meetups for select to authenticated using (true);
drop policy if exists "bu meetups written by owner" on public.bu_meetups;
create policy "bu meetups written by owner" on public.bu_meetups for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "bu meetups deleted by owner" on public.bu_meetups;
create policy "bu meetups deleted by owner" on public.bu_meetups for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "bu joins readable" on public.bu_meetup_joins;
create policy "bu joins readable" on public.bu_meetup_joins for select to authenticated using (true);
drop policy if exists "bu joins added by self" on public.bu_meetup_joins;
create policy "bu joins added by self" on public.bu_meetup_joins for insert to authenticated with check (auth.uid() = user_id);
-- 「行く」は upsert なので、更新の許可も要る
drop policy if exists "bu joins updated by self" on public.bu_meetup_joins;
create policy "bu joins updated by self" on public.bu_meetup_joins for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "bu joins removed by self" on public.bu_meetup_joins;
create policy "bu joins removed by self" on public.bu_meetup_joins for delete to authenticated using (auth.uid() = user_id);
