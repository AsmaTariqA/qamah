import { Suspense } from "react";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { getCommitments, getShawwalFasts } from "@/lib/data";
import { canReflect } from "@/lib/ramadan-day";
import { getSession } from "@/lib/supabase/server";
import { ButtonLink } from "@/components/ui/button";
import { Orbit } from "@/components/ui/orbit";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { ShawwalTracker } from "./shawwal-tracker";

export const metadata: Metadata = { title: "Shawwal" };

export default function ShawwalPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <ShawwalContent />
    </Suspense>
  );
}

async function ShawwalContent() {
  const { arc } = await readArc();
  const session = await getSession();
  if (!session) {
    return (
      <PublicShell arc={arc}>
        <NoSession />
      </PublicShell>
    );
  }

  const after = await getCommitments(session.supabase, "after");
  const fasts = arc.phase === "after" ? await getShawwalFasts(session.supabase) : [];

  return (
    <AppShell arc={arc}>
      <ShawwalScreen
        phase={arc.phase}
        daysSinceEid={arc.daysSinceEid}
        canPlan={canReflect(arc)}
        habits={after.map((c) => ({ goal: c.plan_version === "goal" ? c.goal : c.backup, intention: c.intention, daysPerWeek: c.days_per_week }))}
        fasts={fasts.map((f) => f.fast_number)}
      />
    </AppShell>
  );
}

/**
 * Shawwal: the journey's continuation. First what you are carrying forward
 * (or the way to choose it), then the six fasts, tracked privately.
 */
function ShawwalScreen({
  phase,
  daysSinceEid,
  canPlan,
  habits,
  fasts,
}: {
  phase: string;
  daysSinceEid: number | null;
  canPlan: boolean;
  habits: { goal: string; intention: string; daysPerWeek: number }[];
  fasts: number[];
}) {
  return (
    <>
      <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
        <header className="flex flex-col items-start gap-4 lg:col-span-7">
          <p className="t-meta text-muted-foreground">
            {phase === "after" && daysSinceEid !== null
              ? `Shawwal · ${daysSinceEid} ${daysSinceEid === 1 ? "day" : "days"} since Eid`
              : "Shawwal"}
          </p>
          <h1 className="t-display">What will you carry forward?</h1>
          {habits.length === 0 &&
            (canPlan ? (
              <ButtonLink href="/reflect" variant="primary" arrow className="mt-2">
                Create my Shawwal plan
              </ButtonLink>
            ) : (
              <p className="t-ui">Opens after you reflect.</p>
            ))}
        </header>
        <div className="flex lg:col-span-5 lg:justify-end">
          <Orbit motif="return" plate="maroon" size={240} />
        </div>
      </div>

      {habits.length > 0 && (
        <section className="flex flex-col gap-4">
          <ol className="grid gap-4 md:grid-cols-3">
            {habits.map((h, i) => (
              <li key={i} className="on-surface flex flex-col justify-between gap-8 rounded-[24px] bg-parchment p-6 text-night">
                <span className="flex items-baseline gap-2">
                  <span className="t-figure text-[48px]">{h.daysPerWeek}</span>
                  <span className="t-meta text-muted-foreground">{h.daysPerWeek === 1 ? "day" : "days"} a week</span>
                </span>
                <span className="flex flex-col gap-1">
                  <span className="t-title">{h.goal}</span>
                  {h.intention && <span className="t-ui text-muted-foreground">{h.intention}</span>}
                </span>
              </li>
            ))}
          </ol>
          <ButtonLink href="/plan" variant="link" arrow className="self-start">
            Edit plan
          </ButtonLink>
        </section>
      )}

      <section className="flex flex-col gap-6 rounded-[28px] bg-wash p-6 md:p-10">
        <div className="flex flex-col gap-1">
          <h2 className="t-heading">Six fasts of Shawwal</h2>
          <p className="t-ui text-muted-foreground">
            {phase === "after"
              ? "Any days this month."
              : phase === "eid"
                ? "Starts tomorrow."
                : "Opens after Eid."}
          </p>
        </div>
        {phase === "after" && <ShawwalTracker done={fasts} />}
      </section>
    </>
  );
}
