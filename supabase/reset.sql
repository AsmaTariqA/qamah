-- Drops every Qamah table and function, so schema.sql can run clean.
-- Deletes all Qamah data. Auth users are kept.
drop function if exists public.receive_stranger_letter();
drop function if exists public.hold_risky_letter() cascade;
drop table if exists public.agent_proposals cascade;
drop table if exists public.rest_days cascade;
drop table if exists public.shawwal_fasts cascade;
drop table if exists public.reflections cascade;
drop table if exists public.continuity_plans cascade;
drop table if exists public.eid_reflections cascade;
drop table if exists public.letter_deliveries cascade;
drop table if exists public.stranger_letters cascade;
drop table if exists public.letters cascade;
drop table if exists public.checkins cascade;
drop table if exists public.adjustments cascade;
drop table if exists public.commitments cascade;
drop table if exists public.intentions cascade;
drop table if exists public.setups cascade;
