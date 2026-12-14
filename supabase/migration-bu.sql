-- ブライトあっぷを足したときの差分（2026-12-14）
-- Supabaseの管理画面 → SQL Editor に貼って実行する。1回だけでよい。
-- すでに作ってある reports 表の kind に、ブライトあっぷの2つを足す。

alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check
  check (kind in ('nippo','geppo','bu-nippo','bu'));
