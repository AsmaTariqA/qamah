-- Qamah, Dec 2026 features. Run once in the Supabase SQL editor, after schema.sql.
-- Safe to run again: every statement checks before it changes anything.

-- ---------------------------------------------------------------------
-- 1. Rest days: illness, travel, a break from prayer. One neutral state
--    for every reason, never asked. A rest day is not a soft day: the dip
--    logic skips it and "times you came back" steps over it.
-- ---------------------------------------------------------------------
create table if not exists public.rest_days (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  on_date     date not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, on_date)
);

alter table public.rest_days enable row level security;

drop policy if exists "own rest days" on public.rest_days;
create policy "own rest days" on public.rest_days
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 2. Start date: moon sighting differs by country, so each person can move
--    their first of Ramadan from the estimate (-1 to +2 days).
-- ---------------------------------------------------------------------
alter table public.setups
  add column if not exists start_offset smallint not null default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'setups_start_offset_range') then
    alter table public.setups
      add constraint setups_start_offset_range check (start_offset between -1 and 2);
  end if;
end $$;
