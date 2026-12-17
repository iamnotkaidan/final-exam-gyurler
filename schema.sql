-- Run this once in Supabase: SQL Editor, New query, Run.
create table public.runs (
  id bigint generated always as identity primary key,
  function_name text not null check (function_name in ('factorial', 'fibonacci')),
  input integer not null check (input between 0 and 200),
  result text not null check (length(result) <= 400),
  plain_calls integer not null check (plain_calls between 1 and 5000),
  memo_calls integer not null check (memo_calls between 1 and 5000),
  plain_ms double precision not null,
  memo_ms double precision not null,
  stopped boolean not null default false,
  created_at timestamptz not null default now()
);

-- RLS: visitors can read and add runs, but cannot change or delete them.
alter table public.runs enable row level security;
grant select, insert on public.runs to anon;

create policy "anyone can read runs" on public.runs
  for select to anon using (true);

create policy "anyone can add runs" on public.runs
  for insert to anon with check (true);
