-- Qamah, Dec 9: free-text "Other" answers. Run once in the Supabase SQL editor.
-- Safe to run again. The app works without it (it skips the notes), but the
-- "Other" paragraphs are only kept once these columns exist.

-- Prepare, step 2: "Other" time and "Other" things that fill your days.
alter table public.setups add column if not exists notes text check (notes is null or char_length(notes) <= 2000);

-- Today: "Other" as a check-in answer, in the person's own words.
alter table public.checkins add column if not exists note text check (note is null or char_length(note) <= 1000);
