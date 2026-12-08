"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { CommitmentStats, ContinuationSuggestion } from "@/lib/continuity";
import { MAX_AFTER } from "@/lib/continuity";
import type { ArcPhase } from "@/lib/ramadan-day";
import type { Reflection } from "@/lib/types";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, ErrorText, PageHeader, Stat, sectionNumber } from "@/components/ui/layout";
import { ChoiceGroup, Field, Textarea, Toggle } from "@/components/ui/form";
import { Stepper } from "@/components/app/stepper";
import { saveContinuation, saveReflection } from "./actions";

export type ReviewItem = {
  id: string;
  goal: string;
  backup: string;
  intention: string;
  stats: CommitmentStats;
  adjustments: string[];
};

type Stage =
  | { kind: "review"; index: number }
  | { kind: "learned" }
  | { kind: "remember" }
  | { kind: "plan" }
  | { kind: "done" };

const DAYS = [1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: d, label: String(d) }));

export function ReflectFlow({
  items,
  initial,
  existingPlan,
  phase,
}: {
  items: ReviewItem[];
  initial: Reflection | null;
  existingPlan: { goal: string; daysPerWeek: number }[];
  phase: ArcPhase;
}) {
  const [stage, setStage] = useState<Stage>(existingPlan.length > 0 ? { kind: "done" } : { kind: "review", index: 0 });
  const [meaningful, setMeaningful] = useState<string[]>(initial?.meaningful ?? []);
  const [unrealistic, setUnrealistic] = useState<string[]>(initial?.unrealistic ?? []);
  const [learned, setLearned] = useState(initial?.learned ?? "");
  const [remember, setRemember] = useState(initial?.remember ?? "");
  const [suggestions, setSuggestions] = useState<ContinuationSuggestion[]>([]);
  const [plan, setPlan] = useState(existingPlan);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const steps = [...items.map((_, i) => `Goal ${sectionNumber(i + 1)}`), "What you learned", "What to keep", "What comes next"];
  const current =
    stage.kind === "review"
      ? stage.index
      : stage.kind === "learned"
        ? items.length
        : stage.kind === "remember"
          ? items.length + 1
          : items.length + 2;

  function toggle(list: string[], set: (v: string[]) => void, id: string, on: boolean) {
    set(on ? [...list.filter((x) => x !== id), id] : list.filter((x) => x !== id));
  }

  function submitReflection() {
    setError(null);
    startTransition(async () => {
      const result = await saveReflection({ meaningful, unrealistic, learned, remember });
      if (result.ok) {
        setSuggestions(result.suggestions);
        setStage({ kind: "plan" });
      } else setError(result.error);
    });
  }

  function submitPlan() {
    setError(null);
    const chosen = suggestions.filter((s) => s.include);
    startTransition(async () => {
      const result = await saveContinuation(
        chosen.map((s) => ({ sourceId: s.sourceId, version: s.version, daysPerWeek: s.daysPerWeek })),
      );
      if (result.ok) {
        setPlan(chosen.map((s) => ({ goal: s.version === "goal" ? s.goal : s.backup, daysPerWeek: s.daysPerWeek })));
        setStage({ kind: "done" });
      } else setError(result.error);
    });
  }

  if (stage.kind === "done") {
    return (
      <>
        <PageHeader
          meta="After Ramadan"
          title="Ramadan was the practice. This is the rest of the year."
          description={<p>Check in on Today whenever you can. There&apos;s no run to protect, just days you come back.</p>}
          actions={
            <>
              <ButtonLink href="/today" variant="primary" arrow>
                {phase === "after" ? "Go to today" : "Done for now"}
              </ButtonLink>
              <Button variant="ghost" onClick={() => setStage({ kind: "review", index: 0 })}>
                Reflect again
              </Button>
            </>
          }
        />
        <div className="grid gap-4 md:grid-cols-3">
          {plan.map((p, i) => (
            <Card key={i} className="flex flex-col gap-3">
              <span className="t-meta text-muted-foreground">
                {sectionNumber(i + 1)} · {p.daysPerWeek} {p.daysPerWeek === 1 ? "day" : "days"} a week
              </span>
              <span className="t-title">{p.goal}</span>
            </Card>
          ))}
        </div>
        {phase === "after" && (
          <ButtonLink href="/shawwal" variant="link" arrow className="self-start">
            Six fasts of Shawwal
          </ButtonLink>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader size="heading" meta="Reflect" title="Look back before you plan ahead." />
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <Stepper steps={steps} current={current} />

        {stage.kind === "review" &&
          (() => {
            const item = items[stage.index];
            const s = item.stats;
            const last = stage.index === items.length - 1;
            return (
              <Panel>
                <Intro meta={`Goal ${sectionNumber(stage.index + 1)}`} title={item.goal}>
                  {item.intention && <>You wrote: {item.intention}</>}
                </Intro>
                {s.marked === 0 ? (
                  <p className="t-body text-muted-foreground">You didn&apos;t check in on this one.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-6 rounded-[var(--radius-panel)] border border-rule p-5 sm:grid-cols-4">
                    <Stat label="Done" value={s.completed} />
                    <Stat label="Partly" value={s.partial} />
                    <Stat label="Backup" value={s.backup} />
                    <Stat label="Needs adjusting" value={s.adjust} />
                  </div>
                )}
                {item.adjustments.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="t-ui font-medium">Changes you made</span>
                    <ul className="t-ui flex flex-col gap-1 text-muted-foreground">
                      {item.adjustments.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <span className="t-ui font-medium">Looking back on it</span>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Toggle
                      checked={meaningful.includes(item.id)}
                      onChange={(on) => toggle(meaningful, setMeaningful, item.id, on)}
                    >
                      It mattered to me
                    </Toggle>
                    <Toggle
                      checked={unrealistic.includes(item.id)}
                      onChange={(on) => toggle(unrealistic, setUnrealistic, item.id, on)}
                    >
                      It was more than I could carry
                    </Toggle>
                  </div>
                </div>
                <Footer>
                  <Button
                    variant="primary"
                    arrow
                    onClick={() => setStage(last ? { kind: "learned" } : { kind: "review", index: stage.index + 1 })}
                  >
                    Next
                  </Button>
                  {stage.index > 0 && (
                    <Button variant="ghost" onClick={() => setStage({ kind: "review", index: stage.index - 1 })}>
                      Back
                    </Button>
                  )}
                </Footer>
              </Panel>
            );
          })()}

        {(stage.kind === "learned" || stage.kind === "remember") &&
          (() => {
            const learnedStage = stage.kind === "learned";
            return (
              <Panel>
                <Intro
                  title={learnedStage ? "What did this month teach you about yourself?" : "What do you want to remember?"}
                >
                  {learnedStage
                    ? "About your time, your energy, what helped, what didn't."
                    : "Write it to the version of you who'll need it in a few months."}
                </Intro>
                <Field label="In your own words">
                  <Textarea
                    key={stage.kind}
                    personal
                    autoFocus
                    className="min-h-48"
                    value={learnedStage ? learned : remember}
                    maxLength={2000}
                    onChange={(e) => (learnedStage ? setLearned(e.target.value) : setRemember(e.target.value))}
                  />
                </Field>
                {error && <ErrorText>{error}</ErrorText>}
                <Footer>
                  {learnedStage ? (
                    <Button variant="primary" arrow onClick={() => setStage({ kind: "remember" })}>
                      Next
                    </Button>
                  ) : (
                    <Button variant="primary" disabled={pending} onClick={submitReflection}>
                      {pending ? "Saving…" : "Plan what comes next"}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    disabled={pending}
                    onClick={() =>
                      setStage(learnedStage ? { kind: "review", index: items.length - 1 } : { kind: "learned" })
                    }
                  >
                    Back
                  </Button>
                </Footer>
              </Panel>
            );
          })()}

        {stage.kind === "plan" &&
          (() => {
            const included = suggestions.filter((s) => s.include).length;
            return (
              <Panel>
                <Intro title="A few habits for ordinary days.">
                  Built from your month and your answers. Keep up to {MAX_AFTER}. You can change any of it later.
                </Intro>
                <div className="flex flex-col gap-4">
                  {suggestions.map((s, i) => {
                    const update = (patch: Partial<ContinuationSuggestion>) =>
                      setSuggestions((current) => current.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                    return (
                      <div
                        key={s.sourceId}
                        className={`flex flex-col gap-5 rounded-[var(--radius-panel)] border p-5 ${
                          s.include ? "border-ink" : "border-rule"
                        }`}
                      >
                        <Toggle
                          checked={s.include}
                          disabled={!s.include && included >= MAX_AFTER}
                          onChange={(on) => update({ include: on })}
                          description={s.why}
                        >
                          {s.version === "goal" ? s.goal : s.backup}
                        </Toggle>
                        {s.include && (
                          <div className="grid gap-5 md:grid-cols-2">
                            <ChoiceGroup
                              label="Which version"
                              value={s.version}
                              onChange={(v) => update({ version: v })}
                              options={[
                                { value: "goal" as const, label: `The goal, ${s.goalMinutes} min` },
                                { value: "backup" as const, label: `The backup, ${s.backupMinutes} min` },
                              ]}
                            />
                            <ChoiceGroup
                              label="Days a week"
                              value={s.daysPerWeek}
                              onChange={(d) => update({ daysPerWeek: d })}
                              options={DAYS}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {error && <ErrorText>{error}</ErrorText>}
                <Footer>
                  <Button variant="primary" disabled={pending || included === 0} onClick={submitPlan}>
                    {pending ? "Saving…" : "Keep this plan"}
                  </Button>
                  <span className="t-ui text-muted-foreground">
                    {included} of {MAX_AFTER} kept
                  </span>
                </Footer>
              </Panel>
            );
          })()}
      </div>
    </>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <Card padding="lg" className="flex max-w-3xl flex-col gap-8">
      {children}
    </Card>
  );
}

function Intro({ meta, title, children }: { meta?: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {meta && <span className="t-meta text-muted-foreground">{meta}</span>}
      <h2 className="t-heading">{title}</h2>
      {children && <p className="t-body text-muted-foreground">{children}</p>}
    </div>
  );
}

function Footer({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-6">{children}</div>;
}
