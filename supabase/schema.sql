-- Qamah schema. Run once in the Supabase SQL editor.
-- If you ran an earlier Qamah schema, run supabase/reset.sql first.
--
-- Before running:
--   Authentication → Sign In / Providers → Email: enabled (magic link).
--   Authentication → Sign In / Providers → "Allow anonymous sign-ins": on
--     (only the /demo guest session uses it).
--   Authentication → URL Configuration → add http://localhost:3000/auth/callback
--     and your production /auth/callback to Redirect URLs.
--
-- Privacy: every table is scoped to auth.uid(). No table exposes anyone's
-- email or id to anyone else. Stranger letters arrive only through
-- receive_stranger_letter(), which returns the text and nothing else.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Setup: what the person wants to improve, and the time they really have.
-- ---------------------------------------------------------------------
create table if not exists public.setups (
  user_id           uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  improve           text not null check (char_length(improve) between 1 and 500),
  available_minutes smallint not null check (available_minutes between 5 and 600),
  responsibilities  text[] not null default '{}',
  -- Moon sighting differs by country: days from the estimated first of Ramadan.
  start_offset      smallint not null default 0 constraint setups_start_offset_range check (start_offset between -1 and 2),
  -- "Other" answers from Prepare, in the person's own words.
  notes             text check (notes is null or char_length(notes) <= 2000),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Commitments: a few realistic goals, each with a backup (the smaller
-- version for hard days). phase 'ramadan' during the month; phase 'after'
-- for the habits carried into everyday life.
-- ---------------------------------------------------------------------
create table if not exists public.commitments (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  phase           text not null default 'ramadan' check (phase in ('ramadan', 'after')),
  position        smallint not null check (position between 1 and 3),
  intention       text not null default '' check (char_length(intention) <= 300),
  goal            text not null check (char_length(goal) between 1 and 200),
  goal_minutes    smallint not null check (goal_minutes between 1 and 300),
  backup          text not null check (char_length(backup) between 1 and 200),
  backup_minutes  smallint not null check (backup_minutes between 1 and 300),
  slot            text not null default 'anytime'
                  check (slot in ('before_fajr', 'after_fajr', 'midday', 'after_iftar', 'before_sleep', 'anytime')),
  plan_version    text not null default 'goal' check (plan_version in ('goal', 'backup')),
  days_per_week   smallint not null default 7 check (days_per_week between 1 and 7),
  source_id       uuid references public.commitments (id) on delete set null,
  archived_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create unique index if not exists commitments_active_position
  on public.commitments (user_id, phase, position) where archived_at is null;

-- History of every adjustment, so the reflection can show what changed.
create table if not exists public.adjustments (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  commitment_id   uuid not null references public.commitments (id) on delete cascade,
  from_goal       text not null,
  from_minutes    smallint not null,
  to_goal         text not null,
  to_minutes      smallint not null,
  kind            text not null check (kind in ('use_backup', 'smaller', 'edit')),
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Check-ins: one per commitment per calendar date.
-- ---------------------------------------------------------------------
create table if not exists public.checkins (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  commitment_id  uuid not null references public.commitments (id) on delete cascade,
  on_date        date not null,
  state          text not null check (state in ('completed', 'partial', 'backup', 'adjust')),
  -- An "Other" check-in, in the person's own words.
  note           text check (note is null or char_length(note) <= 1000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (commitment_id, on_date)
);
create index if not exists checkins_user_date on public.checkins (user_id, on_date);

-- ---------------------------------------------------------------------
-- Rest days: illness, travel, a break from prayer. No reason is stored.
-- The dip logic skips them; they are never soft days.
-- ---------------------------------------------------------------------
create table if not exists public.rest_days (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  on_date     date not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, on_date)
);

-- ---------------------------------------------------------------------
-- The sealed letter to week-two self. One per person.
-- ---------------------------------------------------------------------
create table if not exists public.letters (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 4000),
  sealed_at  timestamptz not null default now(),
  opened_at  timestamptz
);

-- ---------------------------------------------------------------------
-- Stranger letters, approved by hand (status 'pending' → 'approved').
-- ---------------------------------------------------------------------
create table if not exists public.stranger_letters (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid default auth.uid() references auth.users (id) on delete set null,
  body        text not null check (char_length(body) between 1 and 2000),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  is_seed     boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.letter_deliveries (
  user_id             uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  stranger_letter_id  uuid not null references public.stranger_letters (id) on delete cascade,
  delivered_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- End-of-Ramadan reflection.
--   meaningful / unrealistic: commitment ids the person tagged.
--   learned, remember: their own words.
-- ---------------------------------------------------------------------
create table if not exists public.reflections (
  user_id      uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  meaningful   uuid[] not null default '{}',
  unrealistic  uuid[] not null default '{}',
  learned      text not null default '' check (char_length(learned) <= 2000),
  remember     text not null default '' check (char_length(remember) <= 2000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Shawwal: the six fasts after Eid.
-- ---------------------------------------------------------------------
create table if not exists public.shawwal_fasts (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fast_number  smallint not null check (fast_number between 1 and 6),
  fasted_on    date not null,
  created_at   timestamptz not null default now(),
  primary key (user_id, fast_number)
);

-- ---------------------------------------------------------------------
-- Row level security: everyone sees and changes only their own rows.
-- ---------------------------------------------------------------------
alter table public.setups            enable row level security;
alter table public.commitments       enable row level security;
alter table public.adjustments       enable row level security;
alter table public.checkins          enable row level security;
alter table public.letters           enable row level security;
alter table public.stranger_letters  enable row level security;
alter table public.letter_deliveries enable row level security;
alter table public.reflections       enable row level security;
alter table public.shawwal_fasts     enable row level security;
alter table public.rest_days         enable row level security;

create policy "own setup" on public.setups
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own commitments" on public.commitments
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own adjustments" on public.adjustments
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.commitments c where c.id = commitment_id and c.user_id = auth.uid())
  );

create policy "own checkins" on public.checkins
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.commitments c where c.id = commitment_id and c.user_id = auth.uid())
  );

create policy "own letter" on public.letters
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "submit stranger letter" on public.stranger_letters
  for insert to authenticated
  with check (author_id = auth.uid() and status = 'pending' and is_seed = false);

create policy "own delivery read" on public.letter_deliveries
  for select to authenticated using (user_id = auth.uid());
create policy "own delivery delete" on public.letter_deliveries
  for delete to authenticated using (user_id = auth.uid());

create policy "own reflection" on public.reflections
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own shawwal" on public.shawwal_fasts
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own rest days" on public.rest_days
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- receive_stranger_letter(): this person's one stranger letter, delivered
-- at random the first time. Never their own. Returns only the text.
-- ---------------------------------------------------------------------
create or replace function public.receive_stranger_letter()
returns table (letter_id uuid, letter_body text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_letter uuid;
begin
  if v_uid is null then
    raise exception 'not signed in';
  end if;

  select d.stranger_letter_id into v_letter
  from public.letter_deliveries d
  where d.user_id = v_uid;

  if v_letter is null then
    select s.id into v_letter
    from public.stranger_letters s
    where s.status = 'approved'
      and (s.author_id is null or s.author_id <> v_uid)
    order by random()
    limit 1;

    if v_letter is null then
      return;
    end if;

    insert into public.letter_deliveries (user_id, stranger_letter_id)
    values (v_uid, v_letter)
    on conflict (user_id) do nothing;

    select d.stranger_letter_id into v_letter
    from public.letter_deliveries d
    where d.user_id = v_uid;
  end if;

  return query
  select s.id, s.body
  from public.stranger_letters s
  where s.id = v_letter;
end;
$$;

revoke all on function public.receive_stranger_letter() from public, anon;
grant execute on function public.receive_stranger_letter() to authenticated;

-- ---------------------------------------------------------------------
-- Public "write to a stranger" page (/write). Anyone can write, with or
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

-- ---------------------------------------------------------------------
-- Seeding stranger letters. Use REAL letters from friends and family,
-- with their permission. 20–30 is enough for the demo.
-- ---------------------------------------------------------------------
-- insert into public.stranger_letters (author_id, body, status, is_seed, source) values
--   (null, '<letter one>', 'approved', true, 'seed'),
--   (null, '<letter two>', 'approved', true, 'seed');

-- ---------------------------------------------------------------------
-- Qamah Agent proposals (also in migrations/20261210_agent_proposals.sql).
-- ---------------------------------------------------------------------
create table if not exists public.agent_proposals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  status      text not null default 'pending'
              check (status in ('pending', 'applying', 'approved', 'rejected', 'superseded', 'stale', 'failed')),
  -- 'ai' when the Groq model wrote it, 'rules' when the rule-based fallback did.
  source      text not null check (source in ('ai', 'rules')),
  model       text check (model is null or char_length(model) <= 100),
  summary     text not null check (char_length(summary) between 1 and 600),
  -- [{ commitment_id, before: {...}, after: {...}, reason }]
  changes     jsonb not null check (jsonb_typeof(changes) = 'array'),
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  expires_at  timestamptz not null default (now() + interval '1 day')
);

create index if not exists agent_proposals_user_created
  on public.agent_proposals (user_id, created_at desc);

alter table public.agent_proposals enable row level security;

drop policy if exists "own proposals read" on public.agent_proposals;
create policy "own proposals read" on public.agent_proposals
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "own proposals insert" on public.agent_proposals;
create policy "own proposals insert" on public.agent_proposals
  for insert to authenticated with check (user_id = auth.uid() and status = 'pending');

drop policy if exists "own proposals update" on public.agent_proposals;
create policy "own proposals update" on public.agent_proposals
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own proposals delete" on public.agent_proposals;
create policy "own proposals delete" on public.agent_proposals
  for delete to authenticated using (user_id = auth.uid());
