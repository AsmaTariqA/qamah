import { Suspense } from "react";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { supabaseEnv } from "@/lib/supabase/env";
import { getSession } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, sectionNumber } from "@/components/ui/layout";
import { PublicShell, ShellLoading } from "@/components/app/shell";
import { startDemo } from "./actions";

export const metadata: Metadata = { title: "Demo" };

const STEPS = [
  {
    title: "A sample month",
    body: "We set up a sample person: three goals with backups, a daily plan and a sealed letter.",
  },
  {
    title: "Jump through it",
    body: "Move between days with the strip at the top. Check-ins fill in as a real month would.",
  },
  {
    title: "Try every part",
    body: "Press the stamps, take a smaller alternative when a goal gets hard, open the letter, and reflect at the end.",
  },
];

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
          meta="Demo"
          title="Walk the whole month in a few minutes."
          description={
            <p>
              Ramadan 1448 begins in February. Until then, the demo moves you through it: preparing, the first week,
              the dip in week two, the letter you wrote yourself, the last ten nights, Eid, and after.
            </p>
          }
        />

        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Card as="li" key={s.title} className="flex flex-col gap-2">
              <span className="t-meta text-muted-foreground">{sectionNumber(i + 1)}</span>
              <span className="t-title">{s.title}</span>
              <p className="t-ui text-muted-foreground">{s.body}</p>
            </Card>
          ))}
        </ol>

        {configured ? (
          <form action={startDemo} className="flex flex-col items-start gap-3">
            <Button variant="primary" type="submit" arrow>
              {demo ? "Start over" : "Start the demo"}
            </Button>
            <p className="t-ui max-w-xl text-muted-foreground">
              {session && !session.isGuest
                ? "The demo uses a separate guest session, so starting it signs you out. Your own notebook stays as it is."
                : "It runs as a guest. Nothing you do here touches a real account."}
            </p>
          </form>
        ) : (
          <p className="t-ui text-muted-foreground">The demo needs Supabase connected first.</p>
        )}
      </div>
    </PublicShell>
  );
}
