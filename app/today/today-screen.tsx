"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Arc, CheckState, StartOffset } from "@/lib/ramadan-day";
import { SLOT_LABELS, type Commitment, type DatedCheck, type StrangerLetter } from "@/lib/types";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, ErrorText } from "@/components/ui/layout";
import { Orbit } from "@/components/ui/orbit";
import { Toast } from "@/components/ui/toast";
import { Field, Input } from "@/components/ui/form";
import { CheckIn, type CheckAnswer } from "@/components/ui/stamp";
import { Moon } from "@/components/ui/moon";
import { SelfLetterCard, StrangerLetterCard } from "@/components/app/letters";
import { MonthLedger } from "@/components/app/month-ledger";
import { StartDatePicker } from "@/components/app/start-date";
import { adjustCommitment, setCheckin, setRestDay } from "./actions";

type Props = {
  arc: Arc;
  mode: "ramadan" | "after";
  commitments: Commitment[];
  today: Record<string, CheckState>;
  week: Record<string, number>;
  struggling: string[];
  resting: boolean;
  dip: boolean;
  returns: number;
  reflectOpen: boolean;
  letter: { canOpen: boolean; body: string | null } | null;
  stranger: { canReceive: boolean; letter: StrangerLetter | null; delivered: boolean } | null;
  ledger: { commitments: Commitment[]; checkins: DatedCheck[]; rest: string[] };
  /** Days 1–2 only: confirm the first of Ramadan. */
  start: { choices: { offset: StartOffset; label: string }[]; value: StartOffset } | null;
};

export function TodayScreen(props: Props) {
  const { arc, mode, commitments, today, week, struggling, resting, dip, returns, reflectOpen, letter, stranger, ledger, start } =
    props;
  const router = useRouter();
  // What is saved, and what the person has picked but not saved yet.
  const [saved, setSaved] = useState<Record<string, CheckAnswer>>(today);
  const [picked, setPicked] = useState<Record<string, CheckAnswer>>(today);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState(0);

  // "Other" is saved as "Today was different" with the person's words beside it.
  const changed = commitments.filter(
    (c) => picked[c.id] && (picked[c.id] !== saved[c.id] || (picked[c.id] === "other" && notes[c.id]?.trim())),
  );

  function save() {
    setError(null);
    startTransition(async () => {
      for (const c of changed) {
        const answer = picked[c.id];
        const result = await setCheckin(c.id, answer === "other" ? "adjust" : answer, answer === "other" ? notes[c.id] : undefined);
        if (!result.ok) {
          setError(result.error);
          return;
        }
      }
      setSaved({ ...saved, ...Object.fromEntries(changed.map((c) => [c.id, picked[c.id]])) });
      setToast((t) => t + 1);
      router.refresh();
    });
  }

  // One seal-coloured action per screen: the waiting letter first, else the reflection.
  const letterWaiting = !!letter && letter.canOpen && letter.body === null;
  const marked = commitments.filter((c) => saved[c.id]).length;

  const meta =
    mode === "ramadan"
      ? `Day ${arc.day} of ${arc.length}${
          resting ? " · Rest day" : dip ? " · Hold the backup" : arc.lastTen ? " · The last ten nights" : ""
        }`
      : `${arc.daysSinceEid} ${arc.daysSinceEid === 1 ? "day" : "days"} since Eid${resting ? " · Rest day" : ""}`;

  const line = resting
    ? "A rest day isn't a missed day."
    : dip
      ? "The small version still counts."
      : "Return to what matters.";

  const intentions = Array.from(new Set(commitments.map((c) => c.intention.trim() || c.goal)));

  return (
    <>
      {toast > 0 && <Toast key={toast}>Your check-in is saved.</Toast>}

      {/* 1. Where you are: the day, and this week of moons. */}
      <header className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="flex flex-col gap-3 lg:col-span-5">
          <p className="t-meta text-muted-foreground">{meta}</p>
          <h1 className="font-display text-[clamp(56px,7vw,96px)] font-medium leading-[0.95]">
            {resting ? "Rest today." : "Today."}
          </h1>
          <p className="t-body max-w-[420px] text-muted-foreground">{line}</p>
        </div>
        {mode === "ramadan" && arc.day !== null && (
          <div className="lg:col-span-7">
            <DayStrip day={arc.day} length={arc.length} />
          </div>
        )}
      </header>

      {/* 2. Why: the intention the whole day hangs from. */}
      <section
        aria-label="Your intention"
        className="on-maroon grid items-center gap-8 rounded-[28px] bg-maroon p-7 text-parchment md:grid-cols-[minmax(0,1fr)_auto] md:p-10"
      >
        <div className="flex flex-col gap-4">
          <span className="t-meta">Your intention</span>
          <ul className="flex flex-col gap-3">
            {intentions.map((t, i) => (
              <li
                key={t}
                className={i === 0 ? "font-display text-[clamp(28px,3.2vw,42px)] font-medium leading-[1.12]" : "t-title opacity-80"}
              >
                {t}
              </li>
            ))}
          </ul>
          {reflectOpen && (
            <ButtonLink href="/reflect" variant={letterWaiting ? "secondary" : "primary"} arrow className="mt-2 self-start">
              Reflect on Ramadan
            </ButtonLink>
          )}
        </div>
        <Orbit
          motif="intention"
          plate="night"
          size={230}
          label="At the centre"
          text="Your why"
          className="hidden md:block"
        />
      </section>

      {start && (
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="t-title">Your first day of Ramadan</h2>
          </div>
          <StartDatePicker choices={start.choices} value={start.value} label="Ramadan began for me on" />
        </Card>
      )}

      {/* 3. What: today's plan, then how it went, saved together. Letters wait beside it. */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          {resting ? (
            <RestDay />
          ) : (
            <Card as="section" padding="none" className="flex flex-col">
              <div className="flex flex-wrap items-end justify-between gap-4 px-6 pt-7 md:px-8 md:pt-8">
                <div className="flex flex-col gap-1">
                  <span className="t-meta text-muted-foreground">Today&apos;s plan</span>
                  <h2 className="t-heading">How did today go?</h2>
                </div>
                <span className="t-meta text-muted-foreground">
                  {marked} of {commitments.length} checked in
                </span>
              </div>
              <ol className="flex flex-col">
                {commitments.map((c, i) => (
                  <CommitmentRow
                    key={c.id}
                    commitment={c}
                    first={i === 0}
                    mark={picked[c.id]}
                    note={notes[c.id] ?? ""}
                    weekCount={mode === "after" ? week[c.id] : null}
                    struggling={struggling.includes(c.id) || saved[c.id] === "adjust"}
                    onPress={(answer) => setPicked((p) => ({ ...p, [c.id]: answer }))}
                    onNote={(text) => setNotes((n) => ({ ...n, [c.id]: text }))}
                  />
                ))}
              </ol>
              <div className="flex flex-wrap items-center gap-4 px-6 pt-2 pb-7 md:px-8 md:pb-8">
                <Button variant="primary" disabled={pending || changed.length === 0} onClick={save} arrow={!pending}>
                  {pending ? "Saving…" : "Save check-in"}
                </Button>
                {error && <ErrorText>{error}</ErrorText>}
              </div>
            </Card>
          )}
          {!resting && <RestDayOffer />}
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          {returns > 0 && !resting && (
            <section className="flex flex-col gap-2 rounded-[28px] bg-wash p-6">
              <span className="t-meta text-muted-foreground">Times you came back</span>
              <span key={returns} className="t-figure bump text-[56px]">
                {returns}
              </span>
            </section>
          )}
          {letter && (letter.canOpen || letter.body !== null || mode === "ramadan") && (
            <SelfLetterCard canOpen={letter.canOpen} initialBody={letter.body} primary={letterWaiting} compact />
          )}
          {stranger && (
            <StrangerLetterCard initial={stranger.letter} delivered={stranger.delivered} canReceive={stranger.canReceive} />
          )}
        </aside>
      </div>

      {/* 4. The longer view: the whole month, night by night. */}
      {ledger.commitments.length > 0 && (
        <section className="flex flex-col gap-6 rounded-[28px] bg-wash p-6 md:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="t-meta text-muted-foreground">Your month</span>
              <h2 className="t-heading">Night by night</h2>
            </div>
          </div>
          <MonthLedger arc={arc} commitments={ledger.commitments} checkins={ledger.checkins} rest={ledger.rest} />
        </section>
      )}
    </>
  );
}

/** One planned commitment inside the Today card: what, when, how long, and the four answers. */
function CommitmentRow({
  commitment: c,
  first,
  mark,
  note,
  weekCount,
  struggling,
  onPress,
  onNote,
}: {
  commitment: Commitment;
  first: boolean;
  mark: CheckAnswer | undefined;
  note: string;
  weekCount: number | null;
  struggling: boolean;
  onPress: (answer: CheckAnswer) => void;
  onNote: (note: string) => void;
}) {
  const planned = c.plan_version === "goal" ? c.goal : c.backup;
  const minutes = c.plan_version === "goal" ? c.goal_minutes : c.backup_minutes;
  return (
    <li className={`flex flex-col gap-5 px-6 py-7 md:px-8 ${first ? "" : "border-t-2 border-rule"}`}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="t-meta text-muted-foreground">
            {SLOT_LABELS[c.slot]}
            {c.plan_version === "backup" ? " · Backup for now" : ""}
            {weekCount !== null ? ` · ${weekCount} of ${c.days_per_week} this week` : ""}
          </span>
          <h3 className="t-title">{planned}</h3>
          <span className="t-ui text-muted-foreground">
            {c.plan_version === "goal" ? `Backup: ${c.backup}` : `The goal: ${c.goal}`}
          </span>
        </div>
        <span className="flex items-baseline gap-1">
          <span className="t-figure text-[36px]">{minutes}</span>
          <span className="t-meta text-muted-foreground">min</span>
        </span>
      </div>
      <CheckIn label={`How did today go: ${planned}`} value={mark} note={note} onPress={onPress} onNote={onNote} />
      {struggling && <Adjust commitment={c} />}
    </li>
  );
}

/** Practices that still fit a rest day, whatever the reason for it. */
const REST_PRACTICES = [
  { title: "Dhikr", body: "A few words of remembrance." },
  { title: "Dua", body: "One dua at iftar." },
  { title: "Listen", body: "A few minutes of Quran." },
  { title: "Give", body: "A small sadaqah or kind word." },
];

/** Today as a rest day: no check-ins, a few gentle things that still fit, and a way back. */
function RestDay() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function back() {
    setError(null);
    startTransition(async () => {
      const result = await setRestDay(false);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  return (
    <Card as="section" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="t-title">Something small</h2>
      </div>
      <ul className="flex flex-col gap-4">
        {REST_PRACTICES.map((p) => (
          <li key={p.title} className="flex items-start gap-4">
            <span className="flex flex-col gap-0.5">
              <span className="t-ui font-medium">{p.title}</span>
              <span className="t-ui text-muted-foreground">{p.body}</span>
            </span>
          </li>
        ))}
      </ul>
      <Button variant="ghost" size="sm" disabled={pending} onClick={back} className="self-start">
        {pending ? "Saving…" : "I'm back today: show my plan"}
      </Button>
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}

/** The quiet way in: a rest day for illness, travel or a break from prayer. No reason is asked. */
function RestDayOffer() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function rest() {
    setError(null);
    startTransition(async () => {
      const result = await setRestDay(true);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  if (!open) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} className="self-start">
        + Take a rest day
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-[var(--radius-panel)] bg-wash p-4 md:p-5">
      <div className="flex flex-col gap-1">
        <span className="t-ui font-medium">Take today off. No reason needed.</span>
        <span className="t-ui text-muted-foreground">
          Today won&apos;t count as a hard day, and nothing asks why. Today&apos;s check-ins are cleared.
        </span>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" size="sm" disabled={pending} onClick={rest}>
          {pending ? "Saving…" : "Rest today"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          − Not now
        </Button>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

/** Offers a smaller alternative instead of letting a hard goal go. */
function Adjust({ commitment: c }: { commitment: Commitment }) {
  const router = useRouter();
  const [custom, setCustom] = useState(false);
  const [goal, setGoal] = useState(c.backup);
  const [goalMinutes, setGoalMinutes] = useState(String(c.backup_minutes));
  const [backup, setBackup] = useState("");
  const [backupMinutes, setBackupMinutes] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(input: Parameters<typeof adjustCommitment>[1], message: string) {
    setError(null);
    startTransition(async () => {
      const result = await adjustCommitment(c.id, input);
      if (result.ok) {
        setDone(message);
        router.refresh();
      } else setError(result.error);
    });
  }

  if (done) return <p className="t-ui text-muted-foreground">{done}</p>;

  return (
    <div className="flex flex-col gap-4 rounded-[var(--radius-panel)] bg-wash p-4 md:p-5">
      <div className="flex flex-col gap-1">
        <span className="t-ui font-medium">Plans change. This one can too.</span>
      </div>
      {!custom && (
        <div className="flex flex-wrap gap-3">
          {c.plan_version === "goal" && (
            <Button
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() =>
                run({ kind: "use_backup" }, "Backup is the plan for now.")
              }
            >
              Use the backup: {c.backup}, {c.backup_minutes} min
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setCustom(true)}>
            Make it smaller
          </Button>
        </div>
      )}
      {custom && (
        <div className="grid gap-4 md:grid-cols-[1fr_96px]">
          <Field label="New goal">
            <Input personal value={goal} maxLength={200} onChange={(e) => setGoal(e.target.value)} />
          </Field>
          <Field label="Minutes">
            <Input
              inputMode="numeric"
              value={goalMinutes}
              onChange={(e) => setGoalMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))}
            />
          </Field>
          <Field label="New backup">
            <Input
              personal
              value={backup}
              maxLength={200}
              placeholder="Even smaller"
              onChange={(e) => setBackup(e.target.value)}
            />
          </Field>
          <Field label="Minutes">
            <Input
              inputMode="numeric"
              value={backupMinutes}
              onChange={(e) => setBackupMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))}
            />
          </Field>
          <div className="flex gap-3 md:col-span-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={pending || !goal.trim() || !backup.trim() || !goalMinutes || !backupMinutes}
              onClick={() =>
                run(
                  { kind: "smaller", goal, goal_minutes: Number(goalMinutes), backup, backup_minutes: Number(backupMinutes) },
                  "Saved.",
                )
              }
            >
              Save
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setCustom(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

/** A week of the month around today: each night's real moon. Today is outlined; days still to come are dim. */
function DayStrip({ day, length }: { day: number; length: number }) {
  const start = Math.max(1, Math.min(day - 3, length - 6));
  const days = Array.from({ length: Math.min(7, length) }, (_, i) => start + i);
  return (
    <ol aria-label="This week of Ramadan" className="grid grid-cols-7 gap-1.5 md:gap-2">
      {days.map((d) => {
        const today = d === day;
        return (
          <li
            key={d}
            aria-current={today ? "date" : undefined}
            className={`flex flex-col items-center gap-2 self-start rounded-2xl py-2 sm:py-3 ${today ? "bg-surface text-night" : ""}`}
          >
            <span className={today ? "rounded-full bg-night p-1" : "p-1"}>
              <Moon day={d} size={48} glow={d > day ? "dim" : "lit"} className="size-8 sm:size-12" />
            </span>
            <span className="t-meta text-[11px] whitespace-nowrap sm:text-[14px]">{today ? (
                "Today"
              ) : (
                <>
                  <span className="hidden sm:inline">Day </span>
                  {d}
                </>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
