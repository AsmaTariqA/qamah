-- Qamah, Dec 10: Qamah Agent. Run once in the Supabase SQL editor, after schema.sql.
-- Safe to run again.
--
-- Every change the agent suggests is stored here first, as a proposal, with
-- the plan as it was when the suggestion was made ("before") and the plan it
-- suggests ("after"). Nothing in commitments changes until the person presses
-- Approve; the server then checks the proposal is theirs, still pending, not
-- expired, and that the plan hasn't changed since, before saving it.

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
