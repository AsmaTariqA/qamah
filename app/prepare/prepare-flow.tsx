"use client";

import { useMemo, useState, useTransition } from "react";
import { GOAL_IDEAS, ideaForGoal } from "@/lib/backups";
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
import { Card, Divider, ErrorText, PageHeader, sectionNumber } from "@/components/ui/layout";
import { ChoiceGroup, Field, Input, Select, Textarea, Toggle } from "@/components/ui/form";
import { Envelope } from "@/components/ui/seal";
import { Stepper } from "@/components/app/stepper";
import { WriteStrangerLetter } from "@/components/app/letters";
import { savePrepare } from "./actions";

const STEPS = ["What you hope for", "Your real days", "A few goals", "Your daily plan", "A letter"];

const TIME_OPTIONS = [15, 30, 45, 60, 90, 120].map((m) => ({
  value: m,
  label: m < 60 ? `${m} min` : `${m / 60} ${m === 60 ? "hour" : "hours"}`,
}));

const RESPONSIBILITY_LABELS: Record<Responsibility, string> = {
  work: "Work",
  study: "Study",
  caregiving: "Caring for others",
  household: "Running a home",
  health: "Health",
  commute: "A long commute",
};

type Draft = Omit<CommitmentDraft, "goal_minutes" | "backup_minutes"> & {
  goal_minutes: string;
  backup_minutes: string;
};

function emptyDraft(responsibilities: Responsibility[], index: number): Draft {
  return {
    intention: "",
    goal: "",
    goal_minutes: "",
    backup: "",
    backup_minutes: "",
    slot: suggestSlot(responsibilities, index),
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

const draftEmpty = (d: Draft) => !d.goal.trim() && !d.backup.trim() && !d.intention.trim();
const digits = (v: string) => v.replace(/\D/g, "").slice(0, 3);

export function PrepareFlow({ phase }: { phase: ArcPhase }) {
  const [step, setStep] = useState(0);
  const [sealed, setSealed] = useState(false);
  const [improve, setImprove] = useState("");
  const [available, setAvailable] = useState<number | null>(null);
  const [responsibilities, setResponsibilities] = useState<Responsibility[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([emptyDraft([], 0)]);
  const [letter, setLetter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const filled = drafts.filter((d) => !draftEmpty(d));
  const goalsReady = filled.length > 0 && filled.every(draftComplete);
  const setup: Setup = { improve, available_minutes: available ?? 0, responsibilities };

  const plan = useMemo(
    () => (goalsReady && available ? buildDailyPlan(setup, filled.map(toCommitmentDraft)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [goalsReady, available, responsibilities, drafts],
  );

  function update(index: number, patch: Partial<Draft>) {
    setDrafts((current) => current.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  }

  function seal() {
    setError(null);
    startTransition(async () => {
      const result = await savePrepare({ setup, drafts: filled.map(toCommitmentDraft), letter });
      if (result.ok) setSealed(true);
      else setError(result.error);
    });
  }

  if (sealed) {
    return (
      <>
        <PageHeader
          meta="Prepared"
          title="Sealed. You're ready."
          description={
            <p>
              {phase === "before"
                ? "Your plan is set and your letter waits for week two. Check-ins open on the first day of Ramadan."
                : "Your plan is set and your letter waits for week two."}
            </p>
          }
          actions={
            <ButtonLink href="/today" variant="primary" arrow>
              {phase === "before" ? "See your plan" : "Go to today"}
            </ButtonLink>
          }
        />
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <Card padding="lg" className="flex justify-center">
            <Envelope />
          </Card>
          <WriteStrangerLetter />
        </div>
      </>
    );
  }

  const back = step > 0 && (
    <Button variant="ghost" disabled={pending} onClick={() => setStep(step - 1)}>
      Back
    </Button>
  );

  return (
    <>
      <PageHeader size="heading" meta="Prepare for Ramadan" title="Plan for your weakest self." />

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <Stepper steps={STEPS} current={step} />

        <Card padding="lg" className="flex max-w-3xl flex-col gap-8">
          {step === 0 && (
            <>
              <Intro title="What would you like this Ramadan to change?">
                Not a list of everything. The thing you&apos;d be glad of on Eid.
              </Intro>
              <Field label="In your own words">
                <Textarea personal value={improve} maxLength={500} onChange={(e) => setImprove(e.target.value)} />
              </Field>
              <Footer>
                <Button variant="primary" disabled={!improve.trim()} onClick={() => setStep(1)} arrow>
                  Next
                </Button>
              </Footer>
            </>
          )}

          {step === 1 && (
            <>
              <Intro title="Plan for the days you actually have.">
                Ramadan doesn&apos;t clear your calendar. Be honest about your time, and the plan fits inside it.
              </Intro>
              <ChoiceGroup label="Time you can give each day" options={TIME_OPTIONS} value={available} onChange={setAvailable} />
              <div className="flex flex-col gap-2">
                <span className="t-ui font-medium">What else fills your days</span>
                <div className="grid gap-2 sm:grid-cols-2">
                  {RESPONSIBILITIES.map((r) => (
                    <Toggle
                      key={r}
                      checked={responsibilities.includes(r)}
                      onChange={(on) =>
                        setResponsibilities((current) => (on ? [...current, r] : current.filter((x) => x !== r)))
                      }
                    >
                      {RESPONSIBILITY_LABELS[r]}
                    </Toggle>
                  ))}
                </div>
              </div>
              <Footer>
                <Button
                  variant="primary"
                  disabled={!available}
                  arrow
                  onClick={() => {
                    setDrafts((current) => current.map((d, i) => (draftEmpty(d) ? emptyDraft(responsibilities, i) : d)));
                    setStep(2);
                  }}
                >
                  Next
                </Button>
                {back}
              </Footer>
            </>
          )}

          {step === 2 && (
            <>
              <Intro title="A few goals, each with a backup.">
                Up to three. The backup is the smaller version for days you have nothing left. On those days, the
                backup is the plan.
              </Intro>

              {drafts.map((d, index) => (
                <div key={index} className="flex flex-col gap-5">
                  {index > 0 && <Divider />}
                  <div className="flex items-center justify-between">
                    <span className="t-meta text-muted-foreground">Goal {sectionNumber(index + 1)}</span>
                    {drafts.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDrafts((current) => current.filter((_, i) => i !== index))}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  {draftEmpty(d) && (
                    <div className="flex flex-col gap-2">
                      <span className="t-ui text-muted-foreground">Start from an idea, then make it yours:</span>
                      <div className="flex flex-wrap gap-2">
                        {GOAL_IDEAS.map((idea) => (
                          <button
                            key={idea.label}
                            type="button"
                            onClick={() =>
                              update(index, {
                                intention: idea.intention,
                                goal: idea.goal,
                                goal_minutes: String(idea.goal_minutes),
                                backup: idea.backup,
                                backup_minutes: String(idea.backup_minutes),
                                slot: idea.slot,
                              })
                            }
                            className="h-9 rounded-full border border-rule bg-surface px-3.5 font-label text-[13px] font-medium text-ink transition-colors duration-150 hover:border-faint"
                          >
                            + {idea.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <Field label="Why it matters to you">
                    <Input
                      personal
                      value={d.intention}
                      maxLength={300}
                      placeholder="To feel close to the Quran again"
                      onChange={(e) => update(index, { intention: e.target.value })}
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-[1fr_112px]">
                    <Field label="The goal">
                      <Input
                        personal
                        value={d.goal}
                        maxLength={200}
                        placeholder="Read a juz"
                        onChange={(e) => update(index, { goal: e.target.value })}
                      />
                    </Field>
                    <Field label="Minutes">
                      <Input
                        inputMode="numeric"
                        value={d.goal_minutes}
                        placeholder="40"
                        onChange={(e) => update(index, { goal_minutes: digits(e.target.value) })}
                      />
                    </Field>
                    <Field label="The backup">
                      <Input
                        personal
                        value={d.backup}
                        maxLength={200}
                        placeholder="Read one page, slowly"
                        onChange={(e) => update(index, { backup: e.target.value })}
                      />
                    </Field>
                    <Field label="Minutes">
                      <Input
                        inputMode="numeric"
                        value={d.backup_minutes}
                        placeholder="5"
                        onChange={(e) => update(index, { backup_minutes: digits(e.target.value) })}
                      />
                    </Field>
                  </div>
                  <BackupIdea draft={d} onUse={(patch) => update(index, patch)} />
                  <Field label="When in the day" className="sm:max-w-xs">
                    <Select value={d.slot} onChange={(e) => update(index, { slot: e.target.value as Draft["slot"] })}>
                      {SLOTS.map((s) => (
                        <option key={s} value={s}>
                          {SLOT_LABELS[s]}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  {d.goal_minutes !== "" && Number(d.backup_minutes) > Number(d.goal_minutes) && (
                    <ErrorText>The backup should take less time than the goal.</ErrorText>
                  )}
                </div>
              ))}

              {drafts.length < 3 && (
                <Button
                  variant="secondary"
                  className="self-start"
                  onClick={() => setDrafts((current) => [...current, emptyDraft(responsibilities, current.length)])}
                >
                  Add another goal
                </Button>
              )}

              <Footer>
                <Button variant="primary" disabled={!goalsReady} onClick={() => setStep(3)} arrow>
                  See your daily plan
                </Button>
                {back}
              </Footer>
            </>
          )}

          {step === 3 && plan && (
            <>
              <Intro title="Here is a day you can keep.">
                {plan.notes.map((note) => (
                  <span key={note} className="block">
                    {note}
                  </span>
                ))}
              </Intro>
              <ol className="divide-y divide-rule rounded-[var(--radius-panel)] border border-rule">
                {plan.items.map((item) => {
                  const d = filled[item.index];
                  return (
                    <li key={item.index} className="grid gap-1 px-4 py-4 sm:grid-cols-[150px_1fr] sm:gap-4">
                      <span className="t-ui text-muted-foreground">
                        {SLOT_LABELS[item.slot]} · {item.minutes} min
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <span className="t-title">{item.version === "goal" ? d.goal : d.backup}</span>
                        <span className="t-ui text-muted-foreground">
                          {item.version === "goal" ? `Backup: ${d.backup}` : `Starting with the backup. The goal: ${d.goal}`}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <p className="t-ui text-muted-foreground">
                {plan.planned} of {setup.available_minutes} minutes a day
              </p>
              <Footer>
                <Button variant="primary" onClick={() => setStep(4)} arrow>
                  Write your letter
                </Button>
                <Button variant="ghost" onClick={() => setStep(2)}>
                  Change goals
                </Button>
              </Footer>
            </>
          )}

          {step === 4 && (
            <>
              <Intro title="Write to yourself in week two.">
                Around the second week, motivation thins. Tell that person why you started and what you want them to
                remember. It stays sealed until then.
              </Intro>
              <div className="deckle flex flex-col gap-3 bg-paper px-6 py-8 md:px-8">
                <span className="t-meta text-muted-foreground">To me, in week two</span>
                <textarea
                  className="t-letter min-h-72 w-full resize-y border-0 bg-transparent text-ink focus:outline-none"
                  value={letter}
                  maxLength={4000}
                  onChange={(e) => setLetter(e.target.value)}
                  aria-label="Letter to your week-two self"
                />
              </div>
              {error && <ErrorText>{error}</ErrorText>}
              <Footer>
                <Button variant="primary" disabled={pending || !letter.trim()} onClick={seal}>
                  {pending ? "Sealing…" : "Seal it"}
                </Button>
                {back}
              </Footer>
            </>
          )}
        </Card>
      </div>
    </>
  );
}

function Intro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="t-heading">{title}</h2>
      <p className="t-body text-muted-foreground">{children}</p>
    </div>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-6">{children}</div>;
}

/** When a goal matches a common one and has no backup yet, offer the backup that usually works. */
function BackupIdea({ draft, onUse }: { draft: Draft; onUse: (patch: Partial<Draft>) => void }) {
  if (draft.backup.trim()) return null;
  const idea = ideaForGoal(draft.goal);
  if (!idea) return null;
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-panel)] bg-wash p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-0.5">
        <span className="t-ui text-muted-foreground">A backup that often works</span>
        <span className="t-ui font-medium">
          {idea.backup}, {idea.backup_minutes} min
        </span>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          onUse({
            backup: idea.backup,
            backup_minutes: String(idea.backup_minutes),
            ...(draft.goal_minutes ? {} : { goal_minutes: String(idea.goal_minutes) }),
          })
        }
      >
        Use it
      </Button>
    </div>
  );
}
