-- ポイント制度（2026-12-17 はなさん「go」。判断シートの推奨どおり）
--
-- 点のもと
--   月報を出す          15点（その月に1回でも出していれば）
--   添削に出す           5点（1日1回まで。QRで押す）
--   日報を出す           1点 × 日数（上限20点）
--   Zoomに出る           2点（1日1回まで。QRで押す）
--   クラスメイトへの返信  1点 × 件数（上限10点）
--
-- 月が変わると今月の点は0から。買った服のための「ためた点」は別に数えるので消えない。
-- 日報・月報・返信は、すでにDiscordから取り込んでいるものを数えるだけ。手で入れる所は無い。
--
-- Supabaseの SQL Editor に貼って実行する。何度流しても壊れない書き方にしてある。

-- ① QRで押した記録（Zoomに出た・添削に出した） -------------------------
-- ev ＝ その回の合言葉。「2027-01-09-zoom-2200」のように、先頭10文字が開催日。
create table if not exists public.point_taps (
  user_id uuid        not null references auth.users(id) on delete cascade,
  ev      text        not null,
  kind    text        not null check (kind in ('zoom','tensaku')),
  at      timestamptz not null default now(),
  primary key (user_id, ev, kind)        -- 同じ回を二度押しても増えない
);
create index if not exists point_taps_mine_idx on public.point_taps (user_id, at desc);

alter table public.point_taps enable row level security;
grant select, insert on public.point_taps to authenticated;
grant select, insert, update, delete on public.point_taps to service_role;

drop policy if exists "taps are mine" on public.point_taps;
create policy "taps are mine" on public.point_taps
  for select to authenticated using (user_id = auth.uid());

-- 押せるのは自分の分だけ。しかも開催日が「今日の前後1日」のときだけ。
-- （昔の回や先の回をまとめて押せないようにする。今日の日付で作り話の合言葉を足しても、
--   下の数え方が1日1回までしか点にしないので増えない）
drop policy if exists "tap only around the day" on public.point_taps;
create policy "tap only around the day" on public.point_taps
  for insert to authenticated with check (
    user_id = auth.uid()
    and ev ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9-]{1,40}$'
    and (substring(ev from 1 for 10))::date
        between ((now() at time zone 'Asia/Tokyo')::date - 1)
            and ((now() at time zone 'Asia/Tokyo')::date + 1)
  );

-- ② クラスメイトへの返信（読み取り役が入れる。本文は持たない） ----------
create table if not exists public.discord_replies (
  message_id    text        primary key,
  discord_id    text        not null,   -- 返信した人
  to_discord_id text        not null,   -- 返信された人（自分あてのものは入れない）
  posted_at     timestamptz not null,
  created_at    timestamptz not null default now()
);
create index if not exists discord_replies_mine_idx
  on public.discord_replies (discord_id, posted_at desc);

alter table public.discord_replies enable row level security;
grant select on public.discord_replies to authenticated;
grant select, insert, update, delete on public.discord_replies to service_role;

drop policy if exists "replies are mine" on public.discord_replies;
create policy "replies are mine" on public.discord_replies
  for select to authenticated using (discord_id = public.my_discord_id());

-- ③ 期（クラス分けのもと）。本人が1回だけえらぶ -------------------------
-- Discordの役職にも、UTAGEの会員にも「何期生か」を結びつける材料が無いので、本人に聞く。
create table if not exists public.rmc_members (
  user_id    uuid        primary key references auth.users(id) on delete cascade,
  term       int         not null check (term between 1 and 20),
  updated_at timestamptz not null default now()
);

alter table public.rmc_members enable row level security;
grant select, insert, update on public.rmc_members to authenticated;
grant select, insert, update, delete on public.rmc_members to service_role;

drop policy if exists "my term"        on public.rmc_members;
drop policy if exists "set my term"    on public.rmc_members;
drop policy if exists "change my term" on public.rmc_members;

create policy "my term" on public.rmc_members
  for select to authenticated using (user_id = auth.uid());
create policy "set my term" on public.rmc_members
  for insert to authenticated with check (user_id = auth.uid());
create policy "change my term" on public.rmc_members
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ④ 点の数え方（ひとりぶん） -------------------------------------------
-- m1 以上 m2 未満の期間で数える。日付は日本時間で切る。
-- これは security definer（置き場の持ち主の力で動く）なので、他人のidを渡せないように
-- 下で authenticated から実行権を取り上げ、入り口は my_points だけにしてある。
create or replace function public.points_of(uid uuid, m1 date, m2 date)
returns table (kind text, n integer, pt integer)
language sql stable security definer set search_path = public, auth as $$
  with me as (
    select (select i.identity_data->>'provider_id'
              from auth.identities i
             where i.user_id = uid and i.provider = 'discord'
             limit 1) as did
  )
  -- 日報：出した日の数。1日1点で、20点まで
  select 'nippo'::text, c.n, least(c.n, 20)
    from (
      select count(distinct ((p.posted_at at time zone 'Asia/Tokyo')::date))::int as n
        from public.discord_posts p, me
       where p.discord_id = me.did and p.kind = 'nippo'
         and (p.posted_at at time zone 'Asia/Tokyo')::date >= m1
         and (p.posted_at at time zone 'Asia/Tokyo')::date <  m2
         and not exists (select 1 from public.hidden_posts h
                          where h.discord_id = p.discord_id
                            and h.message_id = p.message_id)
    ) c
  union all
  -- 月報：その月に1回でも出していれば15点（複数の月をまとめて見るときは月の数ぶん）
  select 'geppo', c.n, c.n * 15
    from (
      select count(distinct to_char((p.posted_at at time zone 'Asia/Tokyo'), 'YYYY-MM'))::int as n
        from public.discord_posts p, me
       where p.discord_id = me.did and p.kind = 'geppo'
         and (p.posted_at at time zone 'Asia/Tokyo')::date >= m1
         and (p.posted_at at time zone 'Asia/Tokyo')::date <  m2
         and not exists (select 1 from public.hidden_posts h
                          where h.discord_id = p.discord_id
                            and h.message_id = p.message_id)
    ) c
  union all
  -- クラスメイトへの返信：1件1点で、10点まで
  select 'henshin', c.n, least(c.n, 10)
    from (
      select count(*)::int as n
        from public.discord_replies r, me
       where r.discord_id = me.did
         and (r.posted_at at time zone 'Asia/Tokyo')::date >= m1
         and (r.posted_at at time zone 'Asia/Tokyo')::date <  m2
    ) c
  union all
  -- Zoomに出た：1日2点
  select 'zoom', c.n, c.n * 2
    from (
      select count(distinct ((t.at at time zone 'Asia/Tokyo')::date))::int as n
        from public.point_taps t
       where t.user_id = uid and t.kind = 'zoom'
         and (t.at at time zone 'Asia/Tokyo')::date >= m1
         and (t.at at time zone 'Asia/Tokyo')::date <  m2
    ) c
  union all
  -- 添削に出した：1日5点
  select 'tensaku', c.n, c.n * 5
    from (
      select count(distinct ((t.at at time zone 'Asia/Tokyo')::date))::int as n
        from public.point_taps t
       where t.user_id = uid and t.kind = 'tensaku'
         and (t.at at time zone 'Asia/Tokyo')::date >= m1
         and (t.at at time zone 'Asia/Tokyo')::date <  m2
    ) c
$$;
revoke execute on function public.points_of(uuid, date, date) from public, anon, authenticated;

-- 今月（または渡された月）の、自分の点の内訳
create or replace function public.my_points(ym text default null)
returns table (kind text, n integer, pt integer)
language sql stable security definer set search_path = public as $$
  select * from public.points_of(
    auth.uid(),
    (coalesce(ym, to_char((now() at time zone 'Asia/Tokyo'), 'YYYY-MM')) || '-01')::date,
    ((coalesce(ym, to_char((now() at time zone 'Asia/Tokyo'), 'YYYY-MM')) || '-01')::date
      + interval '1 month')::date
  )
$$;
revoke execute on function public.my_points(text) from public, anon;
grant  execute on function public.my_points(text) to authenticated;

-- ためた点（はじめからの合計。服はここから買う。月が変わっても消えない）
create or replace function public.my_points_all() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(pt), 0)::int
    from public.points_of(auth.uid(), date '2025-01-01', date '2100-01-01')
$$;
revoke execute on function public.my_points_all() from public, anon;
grant  execute on function public.my_points_all() to authenticated;

-- ⑤ 期ごとの合計（クラス対抗のもと。名前は出さず、人数と合計だけ） -------
-- どの期をどのクラスにするかは data.js の classes で決める（1/8に確定）。
-- ここは期ごとの数字だけを返すので、クラス分けが変わっても作り直さなくてよい。
create or replace function public.class_board(ym text default null)
returns table (term integer, members integer, total integer)
language sql stable security definer set search_path = public, auth as $$
  with win as (
    select (coalesce(ym, to_char((now() at time zone 'Asia/Tokyo'), 'YYYY-MM')) || '-01')::date as m1,
           ((coalesce(ym, to_char((now() at time zone 'Asia/Tokyo'), 'YYYY-MM')) || '-01')::date
             + interval '1 month')::date as m2
  ),
  people as (
    select m.user_id, m.term,
           (select i.identity_data->>'provider_id'
              from auth.identities i
             where i.user_id = m.user_id and i.provider = 'discord'
             limit 1) as did
      from public.rmc_members m
  ),
  nip as (
    select p.user_id,
           least(count(distinct ((d.posted_at at time zone 'Asia/Tokyo')::date)), 20)::int as pt
      from people p
      join public.discord_posts d on d.discord_id = p.did and d.kind = 'nippo'
      cross join win
     where (d.posted_at at time zone 'Asia/Tokyo')::date >= win.m1
       and (d.posted_at at time zone 'Asia/Tokyo')::date <  win.m2
       and not exists (select 1 from public.hidden_posts h
                        where h.discord_id = d.discord_id and h.message_id = d.message_id)
     group by p.user_id
  ),
  gep as (
    select p.user_id,
           (count(distinct to_char((d.posted_at at time zone 'Asia/Tokyo'), 'YYYY-MM')) * 15)::int as pt
      from people p
      join public.discord_posts d on d.discord_id = p.did and d.kind = 'geppo'
      cross join win
     where (d.posted_at at time zone 'Asia/Tokyo')::date >= win.m1
       and (d.posted_at at time zone 'Asia/Tokyo')::date <  win.m2
       and not exists (select 1 from public.hidden_posts h
                        where h.discord_id = d.discord_id and h.message_id = d.message_id)
     group by p.user_id
  ),
  hen as (
    select p.user_id, least(count(*), 10)::int as pt
      from people p
      join public.discord_replies r on r.discord_id = p.did
      cross join win
     where (r.posted_at at time zone 'Asia/Tokyo')::date >= win.m1
       and (r.posted_at at time zone 'Asia/Tokyo')::date <  win.m2
     group by p.user_id
  ),
  tap as (
    select p.user_id,
           (count(distinct case when t.kind = 'zoom'
                                then (t.at at time zone 'Asia/Tokyo')::date end) * 2
          + count(distinct case when t.kind = 'tensaku'
                                then (t.at at time zone 'Asia/Tokyo')::date end) * 5)::int as pt
      from people p
      join public.point_taps t on t.user_id = p.user_id
      cross join win
     where (t.at at time zone 'Asia/Tokyo')::date >= win.m1
       and (t.at at time zone 'Asia/Tokyo')::date <  win.m2
     group by p.user_id
  ),
  scored as (
    select user_id, sum(pt)::int as pt
      from (select * from nip
            union all select * from gep
            union all select * from hen
            union all select * from tap) x
     group by user_id
  )
  select p.term::int, count(*)::int, coalesce(sum(s.pt), 0)::int
    from people p
    left join scored s on s.user_id = p.user_id
   group by p.term
   order by p.term
$$;
revoke execute on function public.class_board(text) from public, anon;
grant  execute on function public.class_board(text) to authenticated;
grant  execute on function public.class_board(text) to service_role;
