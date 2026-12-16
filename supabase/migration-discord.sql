-- Discordに貼った日報・月報を、本人だけが見返せるようにする（RMCアプリ）
-- Supabaseの SQL Editor に貼り付けて実行する。何度流しても壊れない書き方にしてある。
--
-- 受講生のやることは今までと変わらない。Discordの部屋に貼るだけ。
-- 1時間ごとに動く読み取り役が、その投稿を書いた人ごとに分けてここに入れる。
-- 読めるのは本人だけ。ほかの人の日報は、このアプリからは見えない。

-- ① Discordに貼られた日報・月報 ---------------------------------------
create table if not exists public.discord_posts (
  message_id text        primary key,          -- Discordのメッセージのid
  discord_id text        not null,             -- 書いた人のDiscordのid
  kind       text        not null check (kind in ('nippo','geppo')),
  author     text        not null default '',  -- 書いた時の表示名（あとで変わっても、この時の名前を残す）
  posted_at  timestamptz not null,
  body       text        not null default '',
  created_at timestamptz not null default now()
);
create index if not exists discord_posts_mine_idx
  on public.discord_posts (discord_id, kind, posted_at desc);

-- ② ログインしている人のDiscordのidを返す ------------------------------
-- auth.identities はSupabaseが持っている場所で、本人には書き換えられない。
-- （user_metadata は本人が書き換えられるので、ここでは使わない）
create or replace function public.my_discord_id() returns text
language sql stable security definer set search_path = public, auth as $$
  select identity_data->>'provider_id'
  from auth.identities
  where user_id = auth.uid() and provider = 'discord'
  limit 1
$$;
revoke execute on function public.my_discord_id() from public, anon;
grant  execute on function public.my_discord_id() to authenticated;

-- ③ だれが読めるか -----------------------------------------------------
alter table public.discord_posts enable row level security;
grant select on public.discord_posts to authenticated;
-- 読み取り役（秘密鍵で動く）が入れられるようにする。RLSは通らないので、きまりは要らない
grant select, insert, update, delete on public.discord_posts to service_role;

-- 読めるのは自分が書いたものだけ。
-- 書き込みは読み取り役（秘密鍵）だけが行うので、入れる側のきまりはここに作らない。
drop policy if exists "discord posts are mine" on public.discord_posts;
create policy "discord posts are mine" on public.discord_posts
  for select to authenticated using (discord_id = public.my_discord_id());
