import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { getAdjustments, getCommitments, getSetup, hasPrepared } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import { AppShell, NoSession, PublicShell, ShellLoading, arcLabel } from "@/components/app/shell";
import { PlanList } from "@/components/app/plan-list";
import { buttonClass } from "@/components/ui/button";
import { Card, PageHeader, SectionTitle, Stat } from "@/components/ui/layout";

export const metadata: Metadata = { title: "Plan" };

const RESPONSIBILITY_WORDS: Record<string, string> = {
  work: "work",
  study: "study",
  caregiving: "caring for others",
  household: "running a home",
  health: "health",
  commute: "a long commute",
};

export default function PlanPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <PlanContent />
    </Suspense>
  );
}

async function PlanContent() {
  const { arc } = await readArc();
  const session = await getSession();
  if (!session) {
    return (
      <PublicShell arc={arc}>
        <NoSession />
      </PublicShell>
    );
  }
  const { supabase } = session;
  if (!(await hasPrepared(supabase))) redirect(arc.phase === "eid" || arc.phase === "after" ? "/today" : "/prepare");

  const [setup, ramadan, after, adjustments] = await Promise.all([
    getSetup(supabase),
    getCommitments(supabase, "ramadan"),
    getCommitments(supabase, "after"),
    getAdjustments(supabase),
  ]);
  const showAfter = after.length > 0;
  const planned = ramadan.reduce((sum, c) => sum + (c.plan_version === "goal" ? c.goal_minutes : c.backup_minutes), 0);

  return (
    <AppShell arc={arc}>
      <PageHeader
        meta={arcLabel(arc).secondary}
        title={showAfter && (arc.phase === "after" || arc.phase === "eid") ? "Your plan for ordinary days" : "Your Ramadan plan"}
        description={setup ? <p>You hoped for this: {setup.improve}</p> : undefined}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
        <div className="flex flex-col gap-8">
          {showAfter && (
            <section className="flex flex-col gap-4">
              <SectionTitle meta="After Ramadan">A few habits to keep</SectionTitle>
              <Card padding="none">
                <PlanList commitments={after} showDays />
              </Card>
            </section>
          )}
          <section className="flex flex-col gap-4">
            <SectionTitle meta="During Ramadan">Each day</SectionTitle>
            <Card padding="none">
              <PlanList commitments={ramadan} />
            </Card>
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          {setup && (
            <Card className="flex flex-col gap-5">
              <Stat label="Planned each day" value={`${planned} min`} note={`of the ${setup.available_minutes} you said you have`} />
              {setup.responsibilities.length > 0 && (
                <p className="t-ui text-muted-foreground">
                  Planned around {setup.responsibilities.map((r) => RESPONSIBILITY_WORDS[r] ?? r).join(", ")}.
                </p>
              )}
            </Card>
          )}
          {(arc.phase === "before" || arc.phase === "ramadan") && (
            <Card className="flex flex-col gap-3">
              <h2 className="t-title">In your calendar</h2>
              <p className="t-ui text-muted-foreground">
                Each goal at its time of day, with its backup in the note, and a reminder when your letter opens. Move
                them to your own prayer times.
              </p>
              <a href="/plan/calendar" download className={buttonClass("secondary", "default", "self-start")}>
                Add to calendar →
              </a>
            </Card>
          )}
          <Card className="flex flex-col gap-3">
            <h2 className="t-title">What changed</h2>
            {adjustments.length === 0 ? (
              <p className="t-ui text-muted-foreground">Nothing yet. When a goal gets hard, you can make it smaller from Today.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {adjustments.map((a, i) => (
                  <li key={i} className="flex flex-col gap-0.5">
                    <span className="t-ui">{a.kind === "use_backup" ? "Switched to the backup" : "Made smaller"}</span>
                    <span className="t-ui text-muted-foreground">
                      {a.from_goal} → {a.to_goal}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </AppShell>
  );
}
