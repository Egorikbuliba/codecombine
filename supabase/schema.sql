-- CodeCombine: таблица дашбордов и правила доступа.
-- Выполнить один раз в Supabase → SQL Editor → New query → Run.

create table if not exists public.boards (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  name text not null default '',
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists boards_user_updated_idx
  on public.boards (user_id, updated_at desc);

alter table public.boards enable row level security;

drop policy if exists "boards select own" on public.boards;
drop policy if exists "boards insert own" on public.boards;
drop policy if exists "boards update own" on public.boards;
drop policy if exists "boards delete own" on public.boards;

create policy "boards select own"
  on public.boards for select
  using (auth.uid() = user_id);

create policy "boards insert own"
  on public.boards for insert
  with check (auth.uid() = user_id);

create policy "boards update own"
  on public.boards for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "boards delete own"
  on public.boards for delete
  using (auth.uid() = user_id);

-- Права на таблицу. Без них PostgREST отвечает "permission denied",
-- даже когда правила RLS настроены.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.boards to authenticated;
revoke all on public.boards from anon;
