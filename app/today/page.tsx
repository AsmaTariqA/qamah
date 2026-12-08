import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import {
  getCheckins,
  getCommitments,
  getReflection,
  getRestDays,
  getSelfLetter,
  hasPrepared,
  hasStrangerLetter,
} from "@/lib/data";
import {
  canOpenSelfLetter,
  canReceiveStrangerLetter,
  canReflect,
  countReturns,
  isDipActive,
  isStruggling,
  startChoices,
  startOffsetOf,
  weekOf,
} from "@/lib/ramadan-day";
import { getSession } from "@/lib/supabase/server";
import type { StrangerLetter } from "@/lib/types";
import { AppShell, NoSession, PublicShell, ShellLoading, arcLabel } from "@/components/app/shell";
import { ButtonLink } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/layout";
import { PlanList } from "@/components/app/plan-list";
import { StartDatePicker } from "@/components/app/start-date";
import { TodayScreen } from "./today-screen";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <TodayContent />
    </Suspense>
  );
}

async function TodayContent() {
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
  const label = arcLabel(arc);

  if (!(await hasPrepared(supabase))) {
    if (arc.phase === "before" || arc.phase === "ramadan") redirect("/prepare");
    return (
      <AppShell arc={arc}>
        <PageHeader
          meta={label.secondary}
          title="Ramadan has ended."
          description={<p>Qamah opens again before next Ramadan. You can still walk through the month in the demo.</p>}
          actions={
            <ButtonLink href="/demo" variant="primary">
              Try the demo
            </ButtonLink>
          }
        />
      </AppShell>
    );
  }

  if (arc.phase === "before") {
    const commitments = await getCommitments(supabase, "ramadan");
    return (
      <AppShell arc={arc}>
        <PageHeader
          meta={label.primary}
          title="Your plan is ready."
          description={<p>Check-ins open on the first day of Ramadan. This is what a day looks like.</p>}
        />
        <Card padding="none">
          <PlanList commitments={commitments} />
        </Card>
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="t-title">When does Ramadan begin where you are?</h2>
            <p className="t-ui text-muted-foreground">
              It depends on the moon sighting. Change it any time, even after the month starts.
            </p>
          </div>
          <StartDatePicker choices={startChoices()} value={startOffsetOf(arc)} />
        </Card>
      </AppShell>
    );
  }

  if (arc.phase === "eid") {
    const reflection = await getReflection(supabase);
    return (
      <AppShell arc={arc}>
        <PageHeader
          meta="Eid al-Fitr"
          title="Eid Mubarak."
          description={
            <p>
              {reflection
                ? "Your reflection is saved. Rest today. Your plan for ordinary days starts tomorrow."
                : "Before the month slips away, look back at what you kept and what you learned."}
            </p>
          }
          actions={
            <ButtonLink href="/reflect" variant="primary" arrow>
              {reflection ? "See your plan" : "Reflect on Ramadan"}
            </ButtonLink>
          }
        />
      </AppShell>
    );
  }

  const mode = arc.phase === "ramadan" ? "ramadan" : "after";
  const commitments = await getCommitments(supabase, mode);

  if (mode === "after" && commitments.length === 0) {
    return (
      <AppShell arc={arc}>
        <PageHeader
          meta={label.primary}
          title="What will you carry on?"
          description={<p>Look back at the month, then choose a few habits to keep in ordinary life.</p>}
          actions={
            <ButtonLink href="/reflect" variant="primary" arrow>
              Reflect and plan
            </ButtonLink>
          }
        />
      </AppShell>
    );
  }

  const [checkins, rest, letter, delivered, ramadanCommitments] = await Promise.all([
    getCheckins(supabase),
    getRestDays(supabase),
    getSelfLetter(supabase),
    hasStrangerLetter(supabase),
    mode === "ramadan" ? Promise.resolve(commitments) : getCommitments(supabase, "ramadan"),
  ]);

  let stranger: StrangerLetter | null = null;
  if (delivered) {
    const { data } = await supabase.rpc("receive_stranger_letter");
    stranger = ((data ?? []) as StrangerLetter[])[0] ?? null;
  }

  const ids = new Set(commitments.map((c) => c.id));
  const mine = checkins.filter((c) => ids.has(c.commitment_id));
  const today = Object.fromEntries(mine.filter((c) => c.on_date === arc.date).map((c) => [c.commitment_id, c.state]));
  const [weekStart] = weekOf(arc.date);
  const week = Object.fromEntries(
    commitments.map((c) => [
      c.id,
      mine.filter((k) => k.commitment_id === c.id && k.on_date >= weekStart && k.on_date <= arc.date && k.state !== "adjust")
        .length,
    ]),
  );
  const ramadanIds = new Set(ramadanCommitments.map((c) => c.id));

  return (
    <AppShell arc={arc}>
      <TodayScreen
        arc={arc}
        mode={mode}
        commitments={commitments}
        today={today}
        week={week}
        struggling={commitments.filter((c) => isStruggling(c.id, arc.date, mine)).map((c) => c.id)}
        resting={rest.includes(arc.date)}
        dip={isDipActive(arc, mine, rest)}
        returns={countReturns(arc.date, mine, rest)}
        start={
          mode === "ramadan" && arc.day !== null && arc.day <= 2
            ? { choices: startChoices(), value: startOffsetOf(arc) }
            : null
        }
        reflectOpen={mode === "ramadan" && canReflect(arc)}
        letter={
          letter && mode === "ramadan"
            ? { canOpen: canOpenSelfLetter(arc, mine, rest), body: letter.opened_at ? letter.body : null }
            : null
        }
        stranger={mode === "ramadan" ? { canReceive: canReceiveStrangerLetter(arc), letter: stranger, delivered } : null}
        ledger={{
          commitments: ramadanCommitments,
          checkins: checkins.filter((c) => ramadanIds.has(c.commitment_id)),
          rest,
        }}
      />
    </AppShell>
  );
}
