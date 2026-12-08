import { Suspense } from "react";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { getStartOffset } from "@/lib/data";
import { startChoices, startOffsetOf } from "@/lib/ramadan-day";
import { getSession } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, SectionTitle } from "@/components/ui/layout";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { StartDatePicker } from "@/components/app/start-date";
import { deleteMyData, signOut } from "./actions";
import { ConfirmDelete } from "./confirm-delete";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const { arc } = await readArc();
  const session = await getSession();
  if (!session) {
    return (
      <PublicShell arc={arc}>
        <NoSession />
      </PublicShell>
    );
  }

  const prepared = !session.isGuest && (await getStartOffset(session.supabase)) !== null;

  return (
    <AppShell arc={arc}>
      <PageHeader
        size="heading"
        meta="Account"
        title={session.isGuest ? "You're in the demo." : "Yours alone."}
        description={
          <p>
            {session.isGuest
              ? "This is a guest session for trying Qamah. Signing out ends it and clears what you did here."
              : "Only you can see what you write here. Nobody in Qamah has a profile, a name or a public page."}
          </p>
        }
      />

      <div className="grid max-w-3xl gap-6">
        <Card className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <span className="t-ui font-medium">{session.isGuest ? "Guest session" : "Signed in"}</span>
            <span className="t-ui text-muted-foreground">{session.isGuest ? "Nothing here is kept." : session.email}</span>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="secondary">
              {session.isGuest ? "End the demo" : "Sign out"}
            </Button>
          </form>
        </Card>

        {prepared && (
          <Card className="flex flex-col gap-4">
            <SectionTitle>Your Ramadan dates</SectionTitle>
            <p className="t-ui text-muted-foreground">
              Ramadan starts on different days in different countries. Pick the first day where you are, and your
              day numbers, letters and Eid follow it.
            </p>
            <StartDatePicker choices={startChoices()} value={startOffsetOf(arc)} />
          </Card>
        )}

        <Card className="flex flex-col gap-3">
          <SectionTitle>Privacy</SectionTitle>
          <ul className="t-ui flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground">
            <li>Your goals, check-ins, letters and reflection are visible only to you.</li>
            <li>The letter you leave for a stranger carries no name, and theirs carries none either.</li>
            <li>There are no streaks, rankings or comparisons with anyone.</li>
          </ul>
        </Card>

        {!session.isGuest && (
          <Card className="flex flex-col gap-4">
            <SectionTitle>Start over</SectionTitle>
            <p className="t-ui text-muted-foreground">
              Deletes your goals, check-ins, letters and reflection. It can&apos;t be undone.
            </p>
            <ConfirmDelete action={deleteMyData} />
          </Card>
        )}
      </div>
    </AppShell>
  );
}
