-- 【使っていない】2027-01-01 はなさんの指示で、ブライトアップのポイントは取りやめ。置き場の計算だけ残っていて、アプリからは呼ばない
-- ブライトアップのポイント（2027-01-01 はなさん決定）
-- ・RMCのポイントとは別に数える（my_points / my_points_all には入れない）
-- ・7期・8期・卒業生も、2027年1月の分から
-- 点のもと：日報 1日10点（月200点まで）／面談前シート 月250点／
--           実績報告部屋 月1回50点／アウトプット部屋 1日10点（月100点まで）
-- SQL Editor に貼って実行する。何度流しても壊れない。

-- ① 取り込める種類に、実績報告部屋とアウトプット部屋を足す
alter table public.discord_posts drop constraint if exists discord_posts_kind_check;
alter table public.discord_posts add constraint discord_posts_kind_check
  check (kind in ('nippo','geppo','bu-nippo','bu-jisseki','bu-output'));

-- ② ひとり・ひと月ぶんを数える。他人のidを渡せないよう、アプリからは直接呼べない
create or replace function public.bu_points_of(uid uuid, m1 date)
returns table (kind text, n integer, pt integer)
language sql stable security definer set search_path = public, auth as $$
  with me as (
    select (select i.identity_data->>'provider_id' from auth.identities i
             where i.user_id = uid and i.provider = 'discord' limit 1) as did
  ),
  d as (   -- 部屋ごとに、出した日の数（1日に何件でも1日）
    select p.kind, count(distinct ((p.posted_at at time zone 'Asia/Tokyo')::date))::int as n
      from public.discord_posts p, me
     where p.discord_id = me.did
       and p.kind in ('bu-nippo','bu-jisseki','bu-output')
       and p.posted_at >= (m1::timestamp at time zone 'Asia/Tokyo')
       and p.posted_at <  ((m1 + interval '1 month') at time zone 'Asia/Tokyo')
       and not exists (select 1 from public.hidden_posts h
                        where h.discord_id = p.discord_id and h.message_id = p.message_id)
     group by p.kind
  ),
  s as (   -- 面談前シートは、はじめて残した日で数える。1月だけは、最後の面談にあわせて12/25から
    select least(count(*), 1)::int as n
      from public.reports r
     where r.user_id = uid and r.kind = 'bu'
       and r.created_at >= ((case when m1 = date '2027-01-01' then date '2026-12-25' else m1 end)::timestamp
                            at time zone 'Asia/Tokyo')
       and r.created_at <  ((m1 + interval '1 month') at time zone 'Asia/Tokyo')
  )
  select 'sheet'::text, s.n, s.n * 250 from s
  union all
  select 'nippo', coalesce(max(d.n),0)::int, least(coalesce(max(d.n),0) * 10, 200)::int from d where d.kind = 'bu-nippo'
  union all
  select 'jisseki', least(coalesce(max(d.n),0), 1)::int, (least(coalesce(max(d.n),0), 1) * 50)::int from d where d.kind = 'bu-jisseki'
  union all
  select 'output', coalesce(max(d.n),0)::int, least(coalesce(max(d.n),0) * 10, 100)::int from d where d.kind = 'bu-output'
$$;
revoke execute on function public.bu_points_of(uuid, date) from public, anon, authenticated;

-- ③ 今月の自分の点
create or replace function public.my_bu_points()
returns table (kind text, n integer, pt integer)
language sql stable security definer set search_path = public as $$
  select * from public.bu_points_of(auth.uid(),
    date_trunc('month', (now() at time zone 'Asia/Tokyo'))::date)
$$;
revoke execute on function public.my_bu_points() from public, anon;
grant  execute on function public.my_bu_points() to authenticated;

-- ④ ためた点（2027年1月から。月ごとに上限をかけてから足す）
create or replace function public.my_bu_points_all() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(p.pt), 0)::int
    from generate_series(timestamp '2027-01-01',
           date_trunc('month', (now() at time zone 'Asia/Tokyo')), interval '1 month') g(m),
         lateral public.bu_points_of(auth.uid(), g.m::date) p
$$;
revoke execute on function public.my_bu_points_all() from public, anon;
grant  execute on function public.my_bu_points_all() to authenticated;
