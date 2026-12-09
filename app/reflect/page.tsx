import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { statsFor } from "@/lib/continuity";
import { getAdjustments, getCheckins, getCommitments, getReflection } from "@/lib/data";
import { canReflect } from "@/lib/ramadan-day";
import { getSession } from "@/lib/supabase/server";
import { ButtonLink } from "@/components/ui/button";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { ReflectFlow, type ReviewItem } from "./reflect-flow";

export const metadata: Metadata = { title: "Reflect" };

export default function ReflectPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <ReflectContent />
    </Suspense>
  );
}

async function ReflectContent() {
  const { arc } = await readArc();
  const session = await getSession();
  if (!session) {
    return (
      <PublicShell arc={arc}>
        <NoSession />
      </PublicShell>
    );
  }

  if (!canReflect(arc)) {
    return (
      <AppShell arc={arc}>
        <header className="flex max-w-3xl flex-col items-start gap-4">
          <p className="t-meta text-muted-foreground">Reflect</p>
          <h1 className="t-display">What did this Ramadan leave with you?</h1>
          <p className="t-body text-muted-foreground">Opens in the last days of Ramadan.</p>
          <ButtonLink href="/today" variant="secondary" arrow>
            Back to today
          </ButtonLink>
        </header>
      </AppShell>
    );
  }

  const { supabase } = session;
  const [commitments, checkins, adjustments, reflection, after] = await Promise.all([
    getCommitments(supabase, "ramadan"),
    getCheckins(supabase),
    getAdjustments(supabase),
    getReflection(supabase),
    getCommitments(supabase, "after"),
  ]);
  if (commitments.length === 0) redirect("/today");

  const items: ReviewItem[] = commitments.map((c) => ({
    id: c.id,
    goal: c.goal,
    backup: c.backup,
    intention: c.intention,
    stats: statsFor(c.id, checkins),
    adjustments: adjustments
      .filter((a) => a.commitment_id === c.id)
      .map((a) => (a.kind === "use_backup" ? `Switched to the backup: ${a.to_goal}` : `Made smaller: ${a.to_goal}`)),
  }));

  return (
    <AppShell arc={arc}>
      <ReflectFlow
        items={items}
        initial={reflection}
        existingPlan={after.map((c) => ({
          goal: c.plan_version === "goal" ? c.goal : c.backup,
          daysPerWeek: c.days_per_week,
        }))}
        phase={arc.phase}
      />
    </AppShell>
  );
}
