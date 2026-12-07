import { Suspense } from "react";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { getShawwalFasts } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import { ButtonLink } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/layout";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { ShawwalTracker } from "./shawwal-tracker";

export const metadata: Metadata = { title: "Six fasts of Shawwal" };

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

  if (arc.phase !== "after") {
    return (
      <AppShell arc={arc}>
        <PageHeader
          meta="Six fasts of Shawwal"
          title={arc.phase === "eid" ? "Not today. Today is Eid." : "These come after Ramadan."}
          description={
            <p>
              {arc.phase === "eid"
                ? "Fasting on the day of Eid isn't allowed. The six fasts can start tomorrow, on any days this month, together or apart."
                : "Once Eid has passed, you can keep track of the six fasts of Shawwal here."}
            </p>
          }
          actions={
            <ButtonLink href="/today" variant="secondary">
              Back to today
            </ButtonLink>
          }
        />
      </AppShell>
    );
  }

  const fasts = await getShawwalFasts(session.supabase);

  return (
    <AppShell arc={arc}>
      <PageHeader
        meta={`Shawwal · ${arc.daysSinceEid} ${arc.daysSinceEid === 1 ? "day" : "days"} since Eid`}
        title="Six days, at your own pace."
        description={<p>Together or apart, any days this month. No order to keep. Mark each one when it&apos;s done.</p>}
      />
      <Card padding="lg" className="max-w-3xl">
        <ShawwalTracker done={fasts.map((f) => f.fast_number)} />
      </Card>
    </AppShell>
  );
}
