import { Suspense } from "react";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { getCheckins, getRestDays, getSelfLetter, hasStrangerLetter } from "@/lib/data";
import { canOpenSelfLetter, canReceiveStrangerLetter } from "@/lib/ramadan-day";
import { getSession } from "@/lib/supabase/server";
import type { StrangerLetter } from "@/lib/types";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { SelfLetterCard, StrangerLetterCard, WriteStrangerLetter } from "@/components/app/letters";
import { PageHeader, SectionTitle } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Letters" };

export default function LettersPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <LettersContent />
    </Suspense>
  );
}

async function LettersContent() {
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
  const [letter, checkins, rest, delivered] = await Promise.all([
    getSelfLetter(supabase),
    getCheckins(supabase),
    getRestDays(supabase),
    hasStrangerLetter(supabase),
  ]);
  let stranger: StrangerLetter | null = null;
  if (delivered) {
    const { data } = await supabase.rpc("receive_stranger_letter");
    stranger = ((data ?? []) as StrangerLetter[])[0] ?? null;
  }
  const canOpen = canOpenSelfLetter(arc, checkins, rest);

  return (
    <AppShell arc={arc}>
      <PageHeader
        meta="Letters"
        title="Words for the hard days."
        description={<p>The letter you wrote yourself, and one from someone you&apos;ll never meet. No names, ever.</p>}
      />
      <div className="grid gap-10 lg:grid-cols-2">
        <section className="flex flex-col gap-4">
          <SectionTitle meta="01">To you, from you</SectionTitle>
          {letter ? (
            <SelfLetterCard canOpen={canOpen} initialBody={letter.opened_at ? letter.body : null} primary={canOpen && !letter.opened_at} />
          ) : (
            <div className="flex flex-col items-start gap-3">
              <p className="t-body text-muted-foreground">You haven&apos;t written one yet. It&apos;s part of preparing.</p>
              <ButtonLink href="/prepare" variant="secondary" arrow>
                Prepare
              </ButtonLink>
            </div>
          )}
        </section>
        <section className="flex flex-col gap-4">
          <SectionTitle meta="02">From a stranger, and to one</SectionTitle>
          <StrangerLetterCard initial={stranger} delivered={delivered} canReceive={canReceiveStrangerLetter(arc)} />
          <WriteStrangerLetter />
        </section>
      </div>
    </AppShell>
  );
}
