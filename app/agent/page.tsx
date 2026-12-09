import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { hasPrepared } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import { getPendingProposal, loadContext } from "@/lib/agent/tools";
import { planFieldsOf } from "@/lib/agent/types";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { AgentScreen } from "./agent-screen";

export const metadata: Metadata = { title: "Adjust" };

export default function AgentPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <AgentContent />
    </Suspense>
  );
}

async function AgentContent() {
  const { arc } = await readArc();
  const session = await getSession();
  if (!session) {
    return (
      <PublicShell arc={arc}>
        <NoSession />
      </PublicShell>
    );
  }
  if (!(await hasPrepared(session.supabase))) redirect(arc.phase === "eid" || arc.phase === "after" ? "/today" : "/prepare");

  const ctx = await loadContext(session, arc);
  const pending = await getPendingProposal(session);
  // A stored suggestion only comes back if it's about goals still in the plan.
  const ids = new Set(ctx.commitments.map((c) => c.id));
  const proposal = pending && pending.changes.every((c) => ids.has(c.commitment_id)) ? pending : null;

  return (
    <AppShell arc={arc}>
      <AgentScreen
        goals={ctx.commitments.map((c) => ({ id: c.id, intention: c.intention, ...planFieldsOf(c) }))}
        available={ctx.setup?.available_minutes ?? null}
        initialProposal={proposal}
      />
    </AppShell>
  );
}
