@AGENTS.md

# Qamah

A private Ramadan companion that plans for your weakest self (buildathon submission "Beyond Ramadan"). Next.js 16.5 App Router with Cache Components and Partial Prefetching, TypeScript, Supabase, Tailwind v4.

**Read `DESIGN.md` before any UI change. If a decision isn't covered there, stop and ask.**

Asma is a self-taught full-stack dev: skip beginner explanations, and when editing code give the full corrected file, never snippets or diffs.

## Product

Before Ramadan: prepare (what to improve, time and responsibilities, up to 3 goals each with a backup, a generated daily plan, a sealed letter to week-two self). During: four-state check-ins (Done, Partly, Backup, Needs adjusting); a struggling goal gets a smaller alternative instead of being dropped; the letter opens in week two; one anonymous stranger letter. End: reflect (per goal: meaningful? too much?; what you learned; what to remember). After: a continuation plan of up to 3 habits with private check-ins.

## Rules

- **Accounts:** Google sign-in only. With `NEXT_PUBLIC_GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` set, `/login` uses Google's popup code client and `signInWithIdToken`, so Google's chooser names our domain, not supabase.co; without them it falls back to Supabase OAuth back through `/auth/callback`. No magic links, no passwords. Everything is private; no profiles, usernames or anything that reveals one person to another. Letters are anonymous. The /demo runs in a separate anonymous guest session.
- **Time:** nothing reads the day except `getArc()` in `lib/ramadan-day.ts`. Server code calls `readArc()` (`lib/arc.ts`), which honours the demo cookie and the visitor's time zone and awaits `io()`; call it inside `<Suspense>`. Never `new Date()` in a component.
- **No streaks, leaderboards or comparison.** Count returns (`countReturns`).
- **No AI required.** The daily plan (`lib/planner.ts`) and continuation plan (`lib/continuity.ts`) are rule-based. Qamah Agent (`/agent`, `lib/agent/*`) uses Groq server-side (`GROQ_API_KEY`), falls back to rules, and only saves a stored proposal after the person presses Approve (`save_approved_plan_update`; never given to the model).

## Map

- `proxy.ts`: refreshes the Supabase session; private routes redirect to `/login`.
- `lib/ramadan-day.ts`: `getArc`, `RAMADAN` dates (1448 estimate: 8 Feb 2027, 30 days; update after moon sighting), `DEMO_JUMPS`, dip, letter windows, `isStruggling`, `countReturns`.
- `lib/arc.ts`, `lib/data.ts`, `lib/planner.ts`, `lib/continuity.ts`, `lib/demo.ts`, `lib/supabase/*`.
- Rest days (`rest_days`): one neutral state, no reason stored; `isDipActive`/`countReturns` skip them. Start date: `setups.start_offset` (-1..2) mirrored to the `qamah_start_offset` cookie (`lib/start.ts`), applied by `getArc({ startOffset })`; `arc.start` is the person's 1 Ramadan, so use `dateOfRamadanDay(d, arc.start)`.
- `lib/backups.ts` (goal ideas with backups), `lib/calendar.ts` (.ics at `/plan/calendar`), `lib/letter-safety.ts` (no links/contacts in stranger letters; a DB trigger flags the same as `held_reason`).
- `supabase/migrations/*.sql`: changes after schema.sql; also folded into schema.sql for fresh installs.
- `supabase/schema.sql` (one file; `reset.sql` drops everything first). Stranger letters are approved by hand (`status = 'approved'`).
- `components/ui/*`: primitives (Button/ButtonLink, Card, PageHeader, SectionTitle, Stat, ErrorText, Field/Input/Textarea/Select/ChoiceGroup/Toggle, Stamp, Seal/Envelope, icons). Build screens from these, never raw styles.
- `components/app/*`: `AppShell` (256px sidebar on desktop, top nav on tablet, tab bar on phones, content max 1200px), `PublicShell`, nav, letters, month ledger, plan list, stepper. `components/demo-bar.tsx` is the top strip in demo mode.
- Routes: `/agent` (Qamah Agent), `/` landing, `/login`, `/auth/callback`, `/prepare`, `/today`, `/plan`, `/plan/calendar`, `/letters`, `/reflect`, `/shawwal`, `/account`, `/demo`, `/write` (public, no account), `/offline`. PWA: `app/manifest.ts`, `app/icons/*` (generated), `public/sw.js`.
- Check-ins are keyed by calendar date (`on_date`).
