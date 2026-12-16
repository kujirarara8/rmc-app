-- 2026-12-16 追加分
-- ① ブライトアップの日報タスク✍も取り込めるようにする（kind に bu-nippo を足す）
-- ② 日報ではないもの（運営のお知らせ・コメント）を、本人が記録から隠せるようにする

-- ① kind のきまりを広げる
alter table public.discord_posts drop constraint if exists discord_posts_kind_check;
alter table public.discord_posts
  add constraint discord_posts_kind_check
  check (kind in ('nippo','geppo','bu-nippo'));

-- ② 隠したもの置き場。だれが・どれを隠したかだけ持つ
create table if not exists public.hidden_posts (
  discord_id text        not null,
  message_id text        not null,
  created_at timestamptz not null default now(),
  primary key (discord_id, message_id)
);

alter table public.hidden_posts enable row level security;
grant select, insert, delete on public.hidden_posts to authenticated;
grant select, insert, update, delete on public.hidden_posts to service_role;

-- 自分の分だけ。読むのも、隠すのも、戻すのも本人だけ
drop policy if exists "hidden posts are mine"        on public.hidden_posts;
drop policy if exists "hide my own posts"            on public.hidden_posts;
drop policy if exists "unhide my own posts"          on public.hidden_posts;

create policy "hidden posts are mine" on public.hidden_posts
  for select to authenticated using (discord_id = public.my_discord_id());

create policy "hide my own posts" on public.hidden_posts
  for insert to authenticated with check (discord_id = public.my_discord_id());

create policy "unhide my own posts" on public.hidden_posts
  for delete to authenticated using (discord_id = public.my_discord_id());

-- アプリは自分のDiscordのidを知らないので、隠すのはこの入り口から頼む
create or replace function public.hide_my_post(mid text) returns void
language sql security invoker set search_path = public as $$
  insert into public.hidden_posts(discord_id, message_id)
  values (public.my_discord_id(), mid)
  on conflict do nothing
$$;
revoke execute on function public.hide_my_post(text) from public, anon;
grant  execute on function public.hide_my_post(text) to authenticated;
