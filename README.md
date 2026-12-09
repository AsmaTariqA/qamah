# Qamah

**Plan for your weakest self.** A private Ramadan companion for before, during and after the month.

Live: [qamah.vercel.app](https://qamah.vercel.app) · Try a whole Ramadan in two minutes: [qamah.vercel.app/demo](https://qamah.vercel.app/demo)

Most Ramadan goals don't fail on the first day. They thin out in the second week, and fade the day after Eid. Most Ramadan apps track streaks, and a streak breaks exactly when someone is struggling. Qamah is built around that moment instead.

## How it works

**Before Ramadan: prepare.** Say what you hope for and how much time you really have. Set up to three goals, each with a **backup**, the smaller version for days you have nothing left (Qamah suggests common ones). Qamah builds a daily plan that fits the time you have, rules-based. You seal a **letter to yourself** for week two, and can add the plan to your calendar.

**During Ramadan: practise and adapt.** Check in each day: *Done*, *Partly*, *Backup* or *Needs adjusting*.
- When two days in a row go soft (one, in week two), Qamah turns gentle: *your backup is enough today*.
- When a goal keeps getting hard, Qamah offers a smaller version instead of letting it be dropped.
- Your sealed letter opens on Day 8, or sooner if the days get hard.
- From week two, one letter arrives from a **stranger** who walked the same road. No names, ever.
- A **rest day** (illness, travel, a break from prayer) is one neutral option. No reason is asked, and it never counts as a hard day.
- Moon sighting differs by country, so you confirm the day Ramadan began for you.

**At Eid: reflect.** For each goal: was it meaningful, was it too much? What did you learn, and what do you want to remember?

**After: continue.** Qamah turns the month into a plan for ordinary days: up to three habits, a few days a week, with private check-ins. Shawwal's six fasts are tracked too.

## Principles

- **No streaks, leaderboards or comparison.** Qamah counts the *times you came back*, not unbroken runs.
- **Private by design.** Google sign-in only. No profiles, usernames or public pages. Row-level security scopes every table to its owner. Stranger letters are anonymous both ways and are read by a person before anyone receives them. *Start over* deletes everything you wrote.
- **No AI required.** The daily plan, the dip, the smaller-goal offer and the after-Ramadan plan are rules you can read in `lib/`. That is a choice, not a gap: what Qamah decides about your month is explainable.

## Write to a stranger

[qamah.vercel.app/write](https://qamah.vercel.app/write): anyone can write a short letter for someone's hardest week, with no account. Letters with links, emails, phone numbers or handles are refused on the page and flagged in the database, and every letter waits for approval.

## Stack

Next.js 16 (App Router, Cache Components, Partial Prefetching) · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, RLS) · Vercel. Installable as a PWA.

| Where | What |
|---|---|
| `lib/ramadan-day.ts` | `getArc()`, the only reader of "what day is it": phases, the dip, letter windows, rest days, `countReturns` |
| `lib/arc.ts` | `readArc()` for server code: demo date, time zone, the person's start date |
| `lib/planner.ts`, `lib/continuity.ts` | The rule-based daily plan and after-Ramadan plan |
| `lib/backups.ts` | Common goals with backups, matched by keyword |
| `lib/calendar.ts` | The .ics export |
| `supabase/schema.sql` | The whole schema with RLS; `supabase/migrations/` holds later changes |
| `app/demo` | A seeded guest month you can jump through: Before, Day 1, Day 11, Night 27, Eid, Shawwal |

## Qamah Agent (`/agent`)

An adaptive planning assistant: tell it how your days have changed and it reads your plan and real check-ins, checks the plan against the time you have, and suggests a lighter version with a reason for each goal. Nothing changes until you press Approve.

- **AI:** Groq's free API (no card), called only from the server. Default models, tried in order: `openai/gpt-oss-120b`, `llama-3.3-70b-versatile`, `openai/gpt-oss-20b`.
- **Tools** (`lib/agent/tools.ts`): `get_user_plan`, `get_recent_check_ins`, `analyze_plan` (rule-based, `lib/agent/analyze.ts`), `propose_plan_update` (validated in `lib/agent/validate.ts`, stored as a pending row in `agent_proposals`, changes nothing) and `save_approved_plan_update`, which the model is never given: it runs only from the Approve button and checks that the proposal is yours, pending, not expired and that your plan hasn't changed since.
- **Fallback:** on a missing or rejected key, a 429, a timeout or no available model, the rule-based planner (`lib/agent/fallback.ts`) answers through the same validation, and the reply says so.
- **Honest:** with no check-ins it says it can't see any. It never claims to have saved anything.

### Setup

1. Run `supabase/migrations/20261210_agent_proposals.sql` in the Supabase SQL editor (already folded into `schema.sql` for fresh installs).
2. Get a free key at console.groq.com → API Keys and add it to `.env.local` and to Vercel (Project → Settings → Environment Variables):

| Variable | Required | |
|---|---|---|
| `GROQ_API_KEY` | yes | Server only. `GROK_API_KEY` is also read. Never prefix with `NEXT_PUBLIC_`. |
| `GROQ_MODEL` | no | Comma-separated model ids to try in order. |
| `GROQ_BASE_URL` | no | Defaults to `https://api.groq.com/openai/v1`. |

3. Restart `npm run dev`. Without a key the page still works, on the rule-based planner.

## Running locally

```bash
# .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# optionally NEXT_PUBLIC_GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET,
# and GROQ_API_KEY for Qamah Agent
npm install
npm run dev
```

In Supabase, run `supabase/schema.sql` once in the SQL editor, enable Google sign-in and anonymous sign-ins (the demo uses a guest session), and add your `/auth/callback` URL to the redirect list.

Ramadan 1448 is estimated to begin on 8 February 2027 (`RAMADAN` in `lib/ramadan-day.ts`). Each person can move their own start by a day either way.

Built for BuildGood 2026.
