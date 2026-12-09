import { Suspense } from "react";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { supabaseEnv } from "@/lib/supabase/env";
import { getSession } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/layout";
import { PublicShell, ShellLoading } from "@/components/app/shell";
import { startDemo, startOwnDemo } from "./actions";

export const metadata: Metadata = { title: "Demo" };

export default function DemoPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <DemoContent />
    </Suspense>
  );
}

async function DemoContent() {
  const { arc, demo } = await readArc();
  const session = await getSession();
  const configured = !!supabaseEnv();

  return (
    <PublicShell arc={arc} signedIn={!!session && !session.isGuest}>
      <div className="flex flex-col gap-10 py-6 md:py-10">
        <PageHeader
          meta="Try Qamah"
          title="See a whole Ramadan in a few minutes"
          description={
            <p>
              Skip through the month. No account needed.
            </p>
          }
        />

        {configured ? (
          <div className="grid gap-4 md:grid-cols-2">
            <form action={startOwnDemo} className="flex flex-col justify-between gap-8 rounded-3xl bg-surface p-6 text-ink md:p-8">
              <div className="flex flex-col gap-2">
                <span className="t-meta text-muted-foreground">Recommended</span>
                <h2 className="t-heading">Start with your own goals</h2>
                <p className="t-ui text-muted-foreground">
                  About two minutes.
                </p>
              </div>
              <Button variant="primary" type="submit" arrow className="self-start">
                Set up my goals
              </Button>
            </form>
            <form action={startDemo} className="flex flex-col justify-between gap-8 rounded-3xl bg-wash p-6 md:p-8">
              <div className="flex flex-col gap-2">
                <span className="t-meta text-muted-foreground">Quicker</span>
                <h2 className="t-heading">Look at a sample month</h2>
                <p className="t-ui text-muted-foreground">
                  Already set up.
                </p>
              </div>
              <Button variant="secondary" type="submit" arrow className="self-start">
                {demo ? "Start the sample again" : "Open the sample"}
              </Button>
            </form>
            <p className="t-ui text-muted-foreground md:col-span-2">
              {session && !session.isGuest
                ? "Starting the demo signs you out. Your notebook stays as it is."
                : "Cleared when you leave."}
            </p>
          </div>
        ) : (
          <p className="t-ui text-muted-foreground">The demo needs Supabase connected first.</p>
        )}
      </div>
    </PublicShell>
  );
}
