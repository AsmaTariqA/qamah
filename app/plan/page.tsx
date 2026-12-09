import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { getAdjustments, getCommitments, getSetup, hasPrepared } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { PlanScreen } from "./plan-screen";

export const metadata: Metadata = { title: "Plan" };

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

  return (
    <AppShell arc={arc}>
      <PlanScreen arc={arc} setup={setup} ramadan={ramadan} after={after} adjustments={adjustments} />
    </AppShell>
  );
}
