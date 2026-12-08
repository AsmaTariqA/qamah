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

-- ---------------------------------------------------------------------
-- 3. Public "write to a stranger" page (/write). Anyone can write, with or
--    without an account. Every letter waits for a person to approve it.
--    Letters with links, emails, phone numbers or handles are flagged in
--    held_reason so they stand out in the queue (the page also refuses them).
-- ---------------------------------------------------------------------
alter table public.stranger_letters
  add column if not exists source text not null default 'app';
alter table public.stranger_letters
  add column if not exists held_reason text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'stranger_letters_source_check') then
    alter table public.stranger_letters
      add constraint stranger_letters_source_check check (source in ('app', 'write', 'seed'));
  end if;
end $$;

create or replace function public.hold_risky_letter()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.is_seed then
    return new;
  end if;
  new.status := 'pending';
  new.held_reason := case
    when new.body ~* '(https?://|www\.|\m[a-z0-9-]+\.(com|net|org|io|co|me|app|ly|gg|pk|uk|in|ae)\M)' then 'link'
    when new.body ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}' then 'email'
    when new.body ~ '\+?\d[\d\s().-]{7,}\d' then 'phone'
    when new.body ~* '(^|\s)@[a-z0-9_.]{3,}|instagram|snapchat|telegram|t\.me/' then 'handle'
    else null
  end;
  return new;
end;
$$;

drop trigger if exists stranger_letters_hold on public.stranger_letters;
create trigger stranger_letters_hold
  before insert on public.stranger_letters
  for each row execute function public.hold_risky_letter();

-- Signed-out writers: no author, always pending, never a seed.
drop policy if exists "write to a stranger" on public.stranger_letters;
create policy "write to a stranger" on public.stranger_letters
  for insert to anon
  with check (author_id is null and status = 'pending' and is_seed = false);

grant insert on public.stranger_letters to anon;

-- ---------------------------------------------------------------------
-- Moderating (run by hand):
--   select id, source, held_reason, created_at, body
--   from public.stranger_letters where status = 'pending' order by created_at;
--
--   update public.stranger_letters set status = 'approved' where id in ('<id>', '<id>');
--   update public.stranger_letters set status = 'rejected' where id in ('<id>');
-- ---------------------------------------------------------------------
