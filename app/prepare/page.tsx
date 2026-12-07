import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { hasPrepared } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { PrepareFlow } from "./prepare-flow";

export const metadata: Metadata = { title: "Prepare" };

export default function PreparePage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <PrepareContent />
    </Suspense>
  );
}

async function PrepareContent() {
  const { arc } = await readArc();
  const session = await getSession();
  if (!session) {
    return (
      <PublicShell arc={arc}>
        <NoSession />
      </PublicShell>
    );
  }
  if (await hasPrepared(session.supabase)) redirect("/today");
  if (arc.phase === "eid" || arc.phase === "after") redirect("/today");

  return (
    <AppShell arc={arc}>
      <PrepareFlow phase={arc.phase} />
    </AppShell>
  );
}
