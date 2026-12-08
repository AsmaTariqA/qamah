"use client";

import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Arc, CheckState, StartOffset } from "@/lib/ramadan-day";
import { SLOT_LABELS, type Commitment, type DatedCheck, type StrangerLetter } from "@/lib/types";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, ErrorText, PageHeader, SectionTitle, Stat, sectionNumber } from "@/components/ui/layout";
import { Field, Input } from "@/components/ui/form";
import { CheckIn } from "@/components/ui/stamp";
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
  const [marks, setMark] = useOptimistic(today, (current, next: { id: string; state: CheckState }) => ({
    ...current,
    [next.id]: next.state,
  }));
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function press(id: string, state: CheckState) {
    setError(null);
    startTransition(async () => {
      setMark({ id, state });
      const result = await setCheckin(id, state);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  // One seal-coloured action per screen: the waiting letter first, else the reflection.
  const letterWaiting = !!letter && letter.canOpen && letter.body === null;
  const marked = commitments.filter((c) => marks[c.id]).length;

  const meta =
    mode === "ramadan"
      ? `Day ${arc.day} of ${arc.length}${
          resting ? " · Rest day" : dip ? " · Hold the backup" : arc.lastTen ? " · The last ten nights" : ""
        }`
      : `${arc.daysSinceEid} ${arc.daysSinceEid === 1 ? "day" : "days"} since Eid${resting ? " · Rest day" : ""}`;

  const title = resting
    ? "Rest today."
    : mode === "after"
      ? "Ordinary days count too."
      : dip
        ? "Your backup is enough today."
        : arc.lastTen
          ? "The last ten. Whatever you can carry."
          : "What did today hold?";

  return (
    <>
      <PageHeader
        meta={meta}
        title={title}
        description={
          resting ? (
            <p>A rest day isn&apos;t a missed day. Nothing today counts against you, and your plan is here tomorrow.</p>
          ) : dip ? (
            <p>This is the stretch where most plans thin out. Doing the small version is still doing it.</p>
          ) : (
            <p>
              {marked} of {commitments.length} checked in today.
            </p>
          )
        }
        actions={
          reflectOpen ? (
            <ButtonLink href="/reflect" variant={letterWaiting ? "secondary" : "primary"} arrow>
              Reflect on Ramadan
            </ButtonLink>
          ) : undefined
        }
      />

      {mode === "ramadan" && arc.day !== null && <DayStrip day={arc.day} length={arc.length} />}

      {start && (
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="t-title">Did Ramadan begin on the right day for you?</h2>
            <p className="t-ui text-muted-foreground">
              The moon is sighted on different nights in different places. Pick your first day and Qamah follows it.
            </p>
          </div>
          <StartDatePicker choices={start.choices} value={start.value} label="Ramadan began for me on" />
        </Card>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <div className="flex flex-col gap-4">
          {resting ? (
            <RestDay />
          ) : (
            <>
              {commitments.map((c, i) => (
                <CommitmentCard
                  key={c.id}
                  n={i + 1}
                  commitment={c}
                  mark={marks[c.id]}
                  weekCount={mode === "after" ? week[c.id] : null}
                  struggling={struggling.includes(c.id) || marks[c.id] === "adjust"}
                  onPress={(state) => press(c.id, state)}
                />
              ))}
              <RestDayOffer />
            </>
          )}
          {error && <ErrorText>{error}</ErrorText>}
        </div>

        <aside className="flex flex-col gap-4">
          {letter && (letter.canOpen || letter.body !== null || mode === "ramadan") && (
            <SelfLetterCard canOpen={letter.canOpen} initialBody={letter.body} primary={letterWaiting} compact />
          )}
          {stranger && (
            <StrangerLetterCard initial={stranger.letter} delivered={stranger.delivered} canReceive={stranger.canReceive} />
          )}
          {returns > 0 && (
            <Card>
              <Stat
                label="Times you came back"
                value={returns}
                note="Each time you picked a goal up again after a hard day. That's the whole practice."
              />
            </Card>
          )}
        </aside>
      </div>

      {ledger.commitments.length > 0 && (
        <Card className="flex flex-col gap-5">
          <SectionTitle meta="Your month">The page so far</SectionTitle>
          <MonthLedger arc={arc} commitments={ledger.commitments} checkins={ledger.checkins} rest={ledger.rest} />
        </Card>
      )}
    </>
  );
}

function CommitmentCard({
  n,
  commitment: c,
  mark,
  weekCount,
  struggling,
  onPress,
}: {
  n: number;
  commitment: Commitment;
  mark: CheckState | undefined;
  weekCount: number | null;
  struggling: boolean;
  onPress: (state: CheckState) => void;
}) {
  const planned = c.plan_version === "goal" ? c.goal : c.backup;
  const minutes = c.plan_version === "goal" ? c.goal_minutes : c.backup_minutes;
  return (
    <Card as="section" className="flex flex-col gap-5">
      <div className="flex items-start gap-4 md:gap-5">
        <span className="t-figure w-10 flex-none pt-0.5 text-[28px] text-faint md:w-12 md:text-[34px]">{sectionNumber(n)}</span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            <Chip>{SLOT_LABELS[c.slot]}</Chip>
            <Chip>{minutes} min</Chip>
            {c.plan_version === "backup" && <Chip>Backup for now</Chip>}
            {weekCount !== null && (
              <Chip>
                {weekCount} of {c.days_per_week} this week
              </Chip>
            )}
          </div>
          <h2 className="t-title">{planned}</h2>
          <span className="t-ui text-muted-foreground">
            {c.plan_version === "goal" ? `Backup: ${c.backup}` : `The goal: ${c.goal}`}
          </span>
        </div>
      </div>
      <CheckIn label={`Check in: ${planned}`} value={mark} onPress={onPress} />
      {struggling && <Adjust commitment={c} />}
    </Card>
  );
}

/** Practices that still fit a rest day, whatever the reason for it. */
const REST_PRACTICES = [
  { title: "Dhikr", body: "SubhanAllah, Alhamdulillah, Allahu Akbar, a few times each, whenever you think of it." },
  { title: "Dua", body: "One honest dua, in your own words, at iftar time." },
  { title: "Listen", body: "Listen to a few minutes of Quran, lying down if you need to." },
  { title: "Give", body: "Send a small sadaqah, or a kind message to someone who's struggling." },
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
        <h2 className="t-title">If you&apos;d like something small</h2>
        <p className="t-ui text-muted-foreground">None of these are goals. They&apos;re here if they help.</p>
      </div>
      <ul className="flex flex-col gap-4">
        {REST_PRACTICES.map((p, i) => (
          <li key={p.title} className="flex items-start gap-4">
            <span className="t-meta w-6 flex-none pt-1 text-faint">{sectionNumber(i + 1)}</span>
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
        <span className="t-ui font-medium">Rest day: illness, travel, or a break from prayer.</span>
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
        <span className="t-ui font-medium">This one has been hard lately.</span>
        <span className="t-ui text-muted-foreground">Make it smaller instead of letting it go.</span>
      </div>
      {!custom && (
        <div className="flex flex-wrap gap-3">
          {c.plan_version === "goal" && (
            <Button
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() =>
                run({ kind: "use_backup" }, "The backup is the plan for now. Step back up whenever it feels easy.")
              }
            >
              Use the backup: {c.backup}, {c.backup_minutes} min
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setCustom(true)}>
            Make it smaller my own way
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
                  "Saved. A smaller goal you keep beats a big one you drop.",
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

/** A small rounded label: time slot, minutes, state. */
function Chip({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-wash-strong px-2.5 py-0.5 t-meta text-ink/80">{children}</span>;
}

/** A week of the month around today, as numbered pills. Past days are quiet, today is ink, the rest are faint. */
function DayStrip({ day, length }: { day: number; length: number }) {
  const start = Math.max(1, Math.min(day - 3, length - 6));
  const days = Array.from({ length: Math.min(7, length) }, (_, i) => start + i);
  return (
    <ol aria-label="This week of Ramadan" className="grid grid-cols-7 gap-1.5 md:max-w-xl md:gap-2">
      {days.map((d) => {
        const today = d === day;
        return (
          <li
            key={d}
            aria-current={today ? "date" : undefined}
            className={`flex flex-col items-center gap-1 rounded-full py-3 ${
              today ? "bg-ink text-paper" : d < day ? "bg-surface text-ink" : "text-faint ring-1 ring-ink/10 ring-inset"
            }`}
          >
            <span className={`font-label text-[10.5px] font-medium ${today ? "text-paper/60" : "text-muted-foreground"}`}>Day</span>
            <span className="t-figure text-[20px]">{d}</span>
          </li>
        );
      })}
    </ol>
  );
}
