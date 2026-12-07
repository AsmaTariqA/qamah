import { Suspense, type ReactNode } from "react";
import { readArc } from "@/lib/arc";
import { hasPrepared } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import type { Arc, CheckState } from "@/lib/ramadan-day";
import { ButtonLink } from "@/components/ui/button";
import { Card, sectionNumber } from "@/components/ui/layout";
import { Envelope } from "@/components/ui/seal";
import { STAMP_LABELS, StampMark } from "@/components/ui/stamp";
import { PublicShell, ShellLoading } from "@/components/app/shell";

export default function Home() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <Landing />
    </Suspense>
  );
}

async function Landing() {
  const { arc } = await readArc();
  const session = await getSession();
  const signedIn = !!session && !session.isGuest;
  const prepared = signedIn ? await hasPrepared(session.supabase) : false;

  return (
    <PublicShell arc={arc} signedIn={signedIn}>
      <section className="grid items-center gap-12 py-8 md:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16 lg:py-20">
        <div className="flex flex-col gap-6">
          <p className="t-meta text-seal">{meta(arc)}</p>
          <h1 className="t-display max-w-xl">Plan for your weakest self.</h1>
          <p className="t-body max-w-xl text-muted">
            Most Ramadan goals don&apos;t fail on the first day. They thin out in the second week, and fade the day
            after Eid. Qamah helps you keep going when motivation and circumstances change.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Next arc={arc} signedIn={signedIn} prepared={prepared} />
            <ButtonLink href="/demo" variant="secondary">
              Try the demo
            </ButtonLink>
          </div>
        </div>
        <Preview />
      </section>

      <section id="how" className="flex scroll-mt-8 flex-col gap-8 border-t border-rule py-14 md:py-20">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="t-meta text-muted">How it works</p>
          <h2 className="t-heading">Before, during, and after the month.</h2>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Point n={1} title="Prepare">
            Say what you hope for and how much time you really have. Set a few goals, each with a smaller backup, and
            seal a letter to yourself for week two.
          </Point>
          <Point n={2} title="Practise and adapt">
            Check in each day. When a goal gets hard, Qamah offers a smaller version instead of letting it go.
          </Point>
          <Point n={3} title="Reflect">
            At the end, look back at what you kept, what mattered, and what was too much.
          </Point>
          <Point n={4} title="Continue">
            Carry a few habits into ordinary days, and keep checking in, privately.
          </Point>
        </ol>
      </section>

      <section className="grid gap-10 border-t border-rule py-14 md:py-20 lg:grid-cols-2 lg:items-center">
        <div className="flex flex-col gap-4">
          <p className="t-meta text-muted">Private by design</p>
          <h2 className="t-heading">Nobody here knows who you are.</h2>
          <p className="t-body text-muted">
            No profiles, usernames or followers, and nothing that compares you with anyone. Qamah counts the times you
            come back, not streaks. Once in the month, a letter arrives from a stranger who walked the same road. It
            carries no name, and neither does yours.
          </p>
        </div>
        <div className="flex justify-center lg:justify-end">
          <Envelope />
        </div>
      </section>
    </PublicShell>
  );
}

function meta(arc: Arc): string {
  switch (arc.phase) {
    case "before":
      return `Ramadan begins in ${arc.daysUntil} ${arc.daysUntil === 1 ? "day" : "days"}`;
    case "ramadan":
      return `Day ${arc.day} of Ramadan`;
    case "eid":
      return "Eid Mubarak";
    case "after":
      return "After Ramadan";
  }
}

function Next({ arc, signedIn, prepared }: { arc: Arc; signedIn: boolean; prepared: boolean }) {
  const late = arc.phase === "eid" || arc.phase === "after";
  if (!signedIn) {
    return (
      <ButtonLink href={late ? "/login?next=/today" : "/login?next=/prepare"} variant="primary" arrow>
        {late ? "Sign in" : "Begin preparing"}
      </ButtonLink>
    );
  }
  if (!prepared && !late) {
    return (
      <ButtonLink href="/prepare" variant="primary" arrow>
        Begin preparing
      </ButtonLink>
    );
  }
  return (
    <ButtonLink href="/today" variant="primary" arrow>
      Go to today
    </ButtonLink>
  );
}

function Point({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <Card as="li" className="flex flex-col gap-2">
      <span className="t-meta text-muted">{sectionNumber(n)}</span>
      <h3 className="t-title">{title}</h3>
      <p className="t-ui text-muted">{children}</p>
    </Card>
  );
}

const PREVIEW_STATES: CheckState[] = ["completed", "partial", "backup", "adjust"];
const PREVIEW_WEEK: (CheckState | "none")[] = ["completed", "completed", "partial", "backup", "none", "backup", "completed"];

/** A still of the Today screen, drawn in code: one goal, its four stamps, and the week so far. */
function Preview() {
  return (
    <div aria-hidden="true" className="relative">
      <Card padding="lg" className="flex flex-col gap-6 envelope-shadow">
        <div className="flex items-center justify-between">
          <span className="t-meta text-seal">Day 11 of 30</span>
          <span className="t-meta text-muted">After Fajr · 40 min</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="t-title">Read a juz</span>
          <span className="t-ui text-muted">Backup: one page, slowly</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {PREVIEW_STATES.map((s) => (
            <div
              key={s}
              className={`flex flex-col items-center gap-2 rounded-[var(--radius-control)] py-3 ${
                s === "backup" ? "bg-wash-strong" : ""
              }`}
            >
              <StampMark state={s} pressed={s === "backup"} />
              <span className={`t-meta text-center ${s === "backup" ? "text-ink" : "text-muted"}`}>
                {STAMP_LABELS[s]}
              </span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-rule pt-5">
          <div className="flex gap-1.5">
            {PREVIEW_WEEK.map((s, i) => (
              <StampMark key={i} state={s} size="sm" />
            ))}
          </div>
          <span className="t-ui text-muted">Came back once</span>
        </div>
      </Card>
    </div>
  );
}
