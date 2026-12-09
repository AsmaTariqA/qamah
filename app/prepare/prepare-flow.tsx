"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { GOAL_IDEAS, ideaForGoal, type GoalIdea } from "@/lib/backups";
import { buildDailyPlan, suggestSlot } from "@/lib/planner";
import type { ArcPhase } from "@/lib/ramadan-day";
import {
  RESPONSIBILITIES,
  SLOTS,
  SLOT_LABELS,
  type CommitmentDraft,
  type Responsibility,
  type Setup,
} from "@/lib/types";
import { Button, ButtonLink } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/layout";
import { ChoiceGroup, Field, Input, Select } from "@/components/ui/form";
import { Envelope } from "@/components/ui/seal";
import { Toast } from "@/components/ui/toast";
import { STEP_ICONS } from "@/components/ui/step-icons";
import { savePrepare } from "./actions";

/** The five steps, named as the landing page names them, kept short. */
const STEPS = ["Intention", "Your days", "Goals", "Daily plan", "Letter"];

/** One short question per step. */
const QUESTIONS = [
  "What do you hope for?",
  "Plan for the days you actually have.",
  "What matters most?",
  "What happens when plans change?",
  "Leave a reminder for yourself.",
];

const TIME_OPTIONS = [15, 30, 45, 60, 90, 120].map((m) => ({
  value: m,
  label: m < 60 ? `${m} min` : `${m / 60} ${m === 60 ? "hour" : "hours"}`,
}));

const RESPONSIBILITY_LABELS: Record<Responsibility, string> = {
  work: "Work",
  study: "Study",
  caregiving: "Caring for others",
  household: "Home",
  health: "Health",
  commute: "Commute",
};

const MAX_INTENTIONS = 3;

type Draft = Omit<CommitmentDraft, "goal_minutes" | "backup_minutes"> & {
  goal_minutes: string;
  backup_minutes: string;
};

function draftFor(intention: string, responsibilities: Responsibility[], index: number, idea?: GoalIdea | null): Draft {
  return {
    intention,
    goal: idea?.goal ?? "",
    goal_minutes: String(idea?.goal_minutes ?? 20),
    backup: idea?.backup ?? "",
    backup_minutes: String(idea?.backup_minutes ?? 5),
    slot: idea?.slot ?? suggestSlot(responsibilities, index),
  };
}

const toCommitmentDraft = (d: Draft): CommitmentDraft => ({
  ...d,
  goal_minutes: Number(d.goal_minutes),
  backup_minutes: Number(d.backup_minutes),
});

function draftComplete(d: Draft): boolean {
  const gm = Number(d.goal_minutes);
  const bm = Number(d.backup_minutes);
  return !!d.goal.trim() && !!d.backup.trim() && gm >= 1 && bm >= 1 && bm <= gm;
}

/**
 * Prepare, as a guided conversation rather than a form: one question at a
 * time. On wide screens the question sits on the left under a large step
 * number, and the answer on a parchment card to the right; on phones they
 * stack. Steps already answered can be revisited from the step list.
 */
export function PrepareFlow({ phase }: { phase: ArcPhase }) {
  const [step, setStep] = useState(0);
  const [sealed, setSealed] = useState(false);
  const [improve, setImprove] = useState("");
  const [available, setAvailable] = useState<number | null>(null);
  const [responsibilities, setResponsibilities] = useState<Responsibility[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [letter, setLetter] = useState("");
  // "Other" answers in step 2: a number of minutes and a few words of their own.
  const [timeOther, setTimeOther] = useState(false);
  const [otherMinutes, setOtherMinutes] = useState("");
  const [timeNote, setTimeNote] = useState("");
  const [daysOther, setDaysOther] = useState(false);
  const [daysNote, setDaysNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const goalsReady = drafts.length > 0 && drafts.every(draftComplete);
  const minutesOther = Number(otherMinutes);
  const minutes = timeOther ? (minutesOther >= 5 && minutesOther <= 600 ? minutesOther : null) : available;
  const setup: Setup = { improve, available_minutes: minutes ?? 0, responsibilities };
  const notes = [
    timeOther && timeNote.trim() ? `My time: ${timeNote.trim()}` : "",
    daysOther && daysNote.trim() ? `What else fills my days: ${daysNote.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const plan = useMemo(
    () => (goalsReady && minutes ? buildDailyPlan(setup, drafts.map(toCommitmentDraft)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [goalsReady, minutes, responsibilities, drafts],
  );

  /** Furthest step that may be opened from the step list. */
  const reachable = !improve.trim() ? 0 : !minutes ? 1 : drafts.length === 0 ? 2 : !goalsReady ? 3 : 4;

  function update(index: number, patch: Partial<Draft>) {
    setDrafts((current) => current.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  }

  function addIntention(text: string, idea?: GoalIdea | null) {
    const intention = text.trim();
    if (!intention || drafts.length >= MAX_INTENTIONS) return;
    if (drafts.some((d) => d.intention.toLowerCase() === intention.toLowerCase())) return;
    setDrafts((current) => [...current, draftFor(intention, responsibilities, current.length, idea ?? ideaForGoal(intention))]);
  }

  function seal() {
    setError(null);
    startTransition(async () => {
      const result = await savePrepare({ setup, drafts: drafts.map(toCommitmentDraft), letter, notes });
      if (result.ok) setSealed(true);
      else setError(result.error);
    });
  }

  if (sealed) return <Complete phase={phase} intentions={drafts.map((d) => d.intention)} />;

  const go = (n: number) => {
    setError(null);
    setStep(n);
  };

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-10">
      <StepList current={step} reachable={reachable} onGo={go} />

      <header key={`q-${step}`} className="rise-in flex items-end gap-5">
        <span className="wordmark text-[72px] text-faint md:text-[96px]" aria-hidden="true">
          {step + 1}
        </span>
        <h1 className="t-display pb-2">{QUESTIONS[step]}</h1>
      </header>

      <section
        key={`a-${step}`}
        aria-label={STEPS[step]}
        className="rise-in flex flex-col gap-8 rounded-[28px] bg-surface p-6 text-ink md:p-10"
      >
        {step === 0 && (
          <>
            <textarea
                className="ruled t-letter min-h-56 w-full resize-y border-0 bg-transparent text-ink placeholder:text-faint focus:outline-none"
                placeholder="I hope this Ramadan..."
                value={improve}
                maxLength={500}
                onChange={(e) => setImprove(e.target.value)}
                aria-label="What you hope for"
              />
            <Footer>
              <Button variant="primary" disabled={!improve.trim()} onClick={() => go(1)} arrow>
                Continue
              </Button>
            </Footer>
          </>
        )}

        {step === 1 && (
          <>
            <PillGroup label="Time each day" role="radiogroup">
              {TIME_OPTIONS.map((o) => (
                <Pill
                  key={o.value}
                  role="radio"
                  on={!timeOther && available === o.value}
                  onClick={() => {
                    setTimeOther(false);
                    setAvailable(o.value);
                  }}
                >
                  {o.label}
                </Pill>
              ))}
              <Pill role="radio" on={timeOther} onClick={() => setTimeOther(true)}>
                Other
              </Pill>
            </PillGroup>
            {timeOther && (
              <OtherField
                minutes={{ value: otherMinutes, onChange: setOtherMinutes }}
                label="In your words"
                placeholder="Some days an hour, some days ten minutes..."
                value={timeNote}
                onChange={setTimeNote}
              />
            )}
            <PillGroup label="Your days also hold">
              {RESPONSIBILITIES.map((r) => {
                const on = responsibilities.includes(r);
                return (
                  <Pill
                    key={r}
                    on={on}
                    role="checkbox"
                    onClick={() => setResponsibilities((current) => (on ? current.filter((x) => x !== r) : [...current, r]))}
                  >
                    {RESPONSIBILITY_LABELS[r]}
                  </Pill>
                );
              })}
              <Pill role="checkbox" on={daysOther} onClick={() => setDaysOther(!daysOther)}>
                Other
              </Pill>
            </PillGroup>
            {daysOther && (
              <OtherField
                label="In your words"
                placeholder="Night shifts twice a week..."
                value={daysNote}
                onChange={setDaysNote}
              />
            )}
            <Footer back={() => go(0)}>
              <Button
                variant="primary"
                disabled={!minutes}
                arrow
                onClick={() => {
                  // Time slots follow the responsibilities, unless the person already chose them.
                  setDrafts((current) =>
                    current.map((d, i) => (d.goal ? d : { ...d, slot: suggestSlot(responsibilities, i) })),
                  );
                  go(2);
                }}
              >
                Continue
              </Button>
            </Footer>
          </>
        )}

        {step === 2 && (
          <>
            <IntentionInput disabled={drafts.length >= MAX_INTENTIONS} onAdd={(t) => addIntention(t)} />

            {drafts.length > 0 && (
              <ol className="flex flex-col gap-2">
                {drafts.map((d, i) => (
                  <li key={d.intention} className="rise-in flex items-center gap-4 rounded-2xl bg-wash px-5 py-4">
                    <span className="wordmark text-[32px] leading-none" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="t-title min-w-0 flex-1">{d.intention}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${d.intention}`}
                      onClick={() => setDrafts((current) => current.filter((_, j) => j !== i))}
                    >
                      −
                    </Button>
                  </li>
                ))}
              </ol>
            )}

            {drafts.length < MAX_INTENTIONS && (
              <PillGroup label="Ideas">
                {GOAL_IDEAS.filter((idea) => !drafts.some((d) => d.intention === idea.intention)).map((idea) => (
                  <Pill key={idea.label} onClick={() => addIntention(idea.intention, idea)}>
                    + {idea.label}
                  </Pill>
                ))}
              </PillGroup>
            )}
            <p className="t-meta text-muted-foreground">Up to three.</p>

            <Footer back={() => go(1)}>
              <Button variant="primary" disabled={drafts.length === 0} onClick={() => go(3)} arrow>
                Continue
              </Button>
            </Footer>
          </>
        )}

        {step === 3 && (
          <>
            {drafts.map((d, index) => (
              <PlanDraft key={d.intention} draft={d} onChange={(patch) => update(index, patch)} />
            ))}

            {plan && (
              <div className="flex flex-col gap-3">
                <span className="t-meta text-muted-foreground">Your day</span>
                <ol className="flex flex-col gap-2">
                  {plan.items.map((item) => {
                    const d = drafts[item.index];
                    return (
                      <li key={item.index} className="flex items-baseline gap-4 rounded-2xl bg-wash px-5 py-3">
                        <span className="t-meta w-24 shrink-0 text-muted-foreground">{SLOT_LABELS[item.slot]}</span>
                        <span className="t-ui min-w-0 flex-1 font-medium">{item.version === "goal" ? d.goal : d.backup}</span>
                        <span className="t-meta shrink-0">{item.minutes} min</span>
                      </li>
                    );
                  })}
                </ol>
                <p className="t-meta text-muted-foreground">
                  {plan.planned} of {setup.available_minutes} min
                </p>
              </div>
            )}

            <Footer back={() => go(2)}>
              <Button variant="primary" disabled={!goalsReady} onClick={() => go(4)} arrow>
                Continue
              </Button>
            </Footer>
          </>
        )}

        {step === 4 && (
          <>
            <div className="flex flex-col gap-3 rounded-2xl bg-wash px-6 py-8 md:px-8">
              <span className="t-meta text-muted-foreground">To me, week two</span>
              <textarea
                className="ruled t-letter min-h-72 w-full resize-y border-0 bg-transparent text-ink placeholder:text-faint focus:outline-none"
                placeholder="Dear future me..."
                value={letter}
                maxLength={4000}
                onChange={(e) => setLetter(e.target.value)}
                aria-label="Letter to your second-week self"
              />
            </div>
            {error && <ErrorText>{error}</ErrorText>}
            <Footer back={pending ? undefined : () => go(3)}>
              <Button variant="primary" disabled={pending || !letter.trim()} onClick={seal} arrow={!pending}>
                {pending ? "Sealing…" : "Seal my letter"}
              </Button>
            </Footer>
          </>
        )}
      </section>
    </div>
  );
}

/**
 * The five steps in a row along the top, each with its own icon. A line runs
 * behind them and fills to the current step, sliding sideways as you move on.
 */
function StepList({ current, reachable, onGo }: { current: number; reachable: number; onGo: (n: number) => void }) {
  const fill = (current / (STEPS.length - 1)) * 100;
  return (
    <nav aria-label="Steps" className="relative">
      <span className="absolute top-7 right-[10%] left-[10%] h-px bg-wash-strong" aria-hidden="true" />
      <span
        className="absolute top-7 left-[10%] h-px bg-[var(--chosen-bg)] transition-[width] duration-700 ease-out"
        style={{ width: `${fill * 0.8}%` }}
        aria-hidden="true"
      />
      <ol className="relative grid grid-cols-5">
        {STEPS.map((s, i) => {
          const state = i === current ? "current" : i <= reachable ? "open" : "ahead";
          const Icon = STEP_ICONS[i];
          return (
            <li key={s} className="flex justify-center">
              <button
                type="button"
                disabled={state === "ahead"}
                aria-current={state === "current" ? "step" : undefined}
                aria-label={`Step ${i + 1}: ${s}`}
                onClick={() => onGo(i)}
                className="group flex flex-col items-center gap-2 disabled:cursor-default"
              >
                <span
                  className={`grid size-14 place-items-center rounded-full border transition-all duration-500 ${
                    state === "current"
                      ? "scale-110 border-transparent bg-[var(--chosen-bg)] text-[var(--chosen-fg)]"
                      : i < current
                        ? "border-transparent bg-surface text-ink"
                        : state === "open"
                          ? "border-wash-strong bg-paper text-ink group-hover:bg-wash"
                          : "border-parchment/25 bg-paper text-parchment/55"
                  }`}
                >
                  <Icon size={26} />
                </span>
                <span
                  className={`hidden font-label text-[13px] font-medium sm:block ${
                    state === "ahead" ? "text-parchment/55" : "text-ink"
                  }`}
                >
                  {s}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Footer({ back, children }: { back?: () => void; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      {children}
      {back && (
        <Button variant="ghost" onClick={back}>
          Back
        </Button>
      )}
    </div>
  );
}

function PillGroup({
  label,
  role = "group",
  children,
}: {
  label: string;
  role?: "group" | "radiogroup";
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <span className="t-ui font-medium">{label}</span>
      <div role={role} aria-label={label} className="flex flex-wrap gap-2">
        {children}
      </div>
    </div>
  );
}

/** A rounded pill: a choice that can be on or off, or an idea to add. */
function Pill({
  on,
  role,
  onClick,
  children,
}: {
  on?: boolean;
  role?: "checkbox" | "radio";
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role ? !!on : undefined}
      onClick={onClick}
      className={`h-11 rounded-full px-5 font-label text-[14px] font-semibold transition-transform duration-200 hover:-translate-y-0.5 active:scale-x-[1.06] active:scale-y-[0.88] ${
        on
          ? "bg-[var(--chosen-bg)] text-[var(--chosen-fg)] [animation:squash-pop_460ms_var(--ease-out-soft)]"
          : "sweep bg-[var(--quiet-bg)] text-[var(--quiet-fg)] [--sweep:var(--quiet-sweep)] [--sweep-fg:var(--quiet-sweep-fg)]"
      }`}
    >
      {children}
    </button>
  );
}

/** "Other": a paragraph in the person's own words, and minutes where the question needs a number. */
function OtherField({
  label,
  placeholder,
  value,
  onChange,
  minutes,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  minutes?: { value: string; onChange: (v: string) => void };
}) {
  return (
    <div className="rise-in flex flex-col gap-4 rounded-2xl bg-wash p-5">
      {minutes && (
        <Field label="About how many minutes a day?" className="max-w-[220px]">
          <Input
            inputMode="numeric"
            value={minutes.value}
            placeholder="25"
            onChange={(e) => minutes.onChange(e.target.value.replace(/\D/g, "").slice(0, 3))}
          />
        </Field>
      )}
      <Field label={label}>
        <textarea
          className="ruled t-letter min-h-28 w-full resize-y border-0 bg-transparent text-ink placeholder:text-faint focus:outline-none"
          placeholder={placeholder}
          value={value}
          maxLength={900}
          onChange={(e) => onChange(e.target.value)}
        />
      </Field>
    </div>
  );
}

/** Type an intention and press Enter or "Add". */
function IntentionInput({ disabled, onAdd }: { disabled: boolean; onAdd: (text: string) => void }) {
  const [text, setText] = useState("");
  function add() {
    if (!text.trim()) return;
    onAdd(text);
    setText("");
  }
  return (
    <div className="flex items-end gap-3">
      <Field label="What would you like to focus on?" className="min-w-0 flex-1">
        <Input
          personal
          value={text}
          maxLength={300}
          disabled={disabled}
          placeholder="Add an intention..."
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
      </Field>
      <Button variant="secondary" disabled={disabled || !text.trim()} onClick={add}>
        Add
      </Button>
    </div>
  );
}

const GOAL_MINUTES = [10, 15, 20, 30, 40, 60, 90];
const BACKUP_MINUTES = [1, 3, 5, 10, 15, 30];

/**
 * One intention's plan: the original plan above, the smaller alternative
 * below it, joined by a line so they read as a pair. Minutes and the time
 * of day are filled in for you and tucked under "Change".
 */
function PlanDraft({ draft: d, onChange }: { draft: Draft; onChange: (patch: Partial<Draft>) => void }) {
  const [details, setDetails] = useState(false);
  const gm = Number(d.goal_minutes);
  const bm = Number(d.backup_minutes);
  const tooLong = d.goal_minutes !== "" && bm > gm;
  const idea = !d.goal.trim() || !d.backup.trim() ? ideaForGoal(d.goal || d.intention) : null;

  return (
    <div className="flex flex-col gap-5 rounded-[24px] bg-wash p-5 md:p-7">
      <p className="t-title">{d.intention}</p>

      <div className="relative flex flex-col gap-6 border-l-2 border-rule pl-5">
        <Field label="Original plan">
          <Input
            personal
            value={d.goal}
            maxLength={200}
            placeholder="What would you like to do?"
            onChange={(e) => onChange({ goal: e.target.value })}
          />
        </Field>
        <Field label="Backup plan">
          <Input
            personal
            value={d.backup}
            maxLength={200}
            placeholder="What's a smaller alternative?"
            onChange={(e) => onChange({ backup: e.target.value })}
          />
        </Field>
      </div>

      {idea && (
        <div className="flex flex-col gap-3 rounded-2xl bg-wash p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <span className="t-meta text-muted-foreground">Idea</span>
            <span className="t-ui font-medium">
              {d.goal.trim() ? "" : `${idea.goal}, or on a hard day: `}
              {idea.backup}
            </span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              onChange({
                ...(d.goal.trim() ? {} : { goal: idea.goal, goal_minutes: String(idea.goal_minutes), slot: idea.slot }),
                ...(d.backup.trim() ? {} : { backup: idea.backup, backup_minutes: String(idea.backup_minutes) }),
              })
            }
          >
            Use it
          </Button>
        </div>
      )}

      {!details ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="t-ui text-muted-foreground">
            {SLOT_LABELS[d.slot]} · {gm || "?"} min · backup {bm || "?"} min
          </span>
          <Button variant="link" size="sm" onClick={() => setDetails(true)}>
            Change
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <ChoiceGroup
            label="Minutes for the plan"
            options={GOAL_MINUTES.map((m) => ({ value: m, label: `${m} min` }))}
            value={GOAL_MINUTES.includes(gm) ? gm : null}
            onChange={(m) => onChange({ goal_minutes: String(m) })}
          />
          <ChoiceGroup
            label="Minutes for the backup"
            options={BACKUP_MINUTES.map((m) => ({ value: m, label: `${m} min` }))}
            value={BACKUP_MINUTES.includes(bm) ? bm : null}
            onChange={(m) => onChange({ backup_minutes: String(m) })}
          />
          <Field label="When in the day" className="sm:max-w-xs">
            <Select value={d.slot} onChange={(e) => onChange({ slot: e.target.value as Draft["slot"] })}>
              {SLOTS.map((s) => (
                <option key={s} value={s}>
                  {SLOT_LABELS[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Button variant="link" size="sm" className="self-start" onClick={() => setDetails(false)}>
            Done
          </Button>
        </div>
      )}
      {tooLong && <ErrorText>The backup should take less time than the plan.</ErrorText>}
    </div>
  );
}

/** The end of Prepare: the sealed envelope on the layered blocks, and the way on. */
export function Complete({ phase, intentions }: { phase: ArcPhase; intentions: string[] }) {
  return (
    <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
      <Toast>Your letter is sealed.</Toast>
      <div className="rise-in flex flex-col items-start gap-6">
        <p className="t-meta text-muted-foreground">{phase === "before" ? "Ready before Ramadan" : "Prepared"}</p>
        <h1 className="t-display">Your Ramadan has a starting point.</h1>
        <ul className="flex flex-col gap-2">
          {intentions.map((t, i) => (
            <li key={t} className="flex items-baseline gap-3">
              <span className="wordmark text-[28px] leading-none" aria-hidden="true">
                {i + 1}
              </span>
              <span className="t-title">{t}</span>
            </li>
          ))}
        </ul>
        <ButtonLink href="/plan" variant="primary" size="lg" arrow className="mt-2">
          See my plan
        </ButtonLink>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Envelope className="max-w-[360px]" />
        <p className="t-meta text-muted-foreground">Opens in week two.</p>
      </div>
    </div>
  );
}
