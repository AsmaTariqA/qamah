import { Suspense } from "react";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { getCheckins, getRestDays, getSelfLetter, hasStrangerLetter } from "@/lib/data";
import { canOpenSelfLetter, canReceiveStrangerLetter } from "@/lib/ramadan-day";
import { getSession } from "@/lib/supabase/server";
import type { StrangerLetter } from "@/lib/types";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { LettersBoard, LettersHeader } from "./letters-board";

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

  return (
    <AppShell arc={arc}>
      <LettersHeader />
      <LettersBoard
        self={{
          exists: !!letter,
          canOpen: canOpenSelfLetter(arc, checkins, rest),
          body: letter?.opened_at ? letter.body : null,
        }}
        stranger={{ initial: stranger, delivered, canReceive: canReceiveStrangerLetter(arc) }}
      />
    </AppShell>
  );
}
