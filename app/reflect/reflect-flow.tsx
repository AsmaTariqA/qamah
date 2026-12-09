"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { CommitmentStats, ContinuationSuggestion } from "@/lib/continuity";
import { MAX_AFTER } from "@/lib/continuity";
import type { ArcPhase } from "@/lib/ramadan-day";
import type { Reflection } from "@/lib/types";
import { Button, ButtonLink } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/layout";
import { ChoiceGroup } from "@/components/ui/form";
import { Orbit } from "@/components/ui/orbit";
import { Toast } from "@/components/ui/toast";
import { saveContinuation, saveReflection } from "./actions";

export type ReviewItem = {
  id: string;
  goal: string;
  backup: string;
  intention: string;
  stats: CommitmentStats;
  adjustments: string[];
};

type Stage = "reflect" | "carry" | "done";

const DAYS = [1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: d, label: String(d) }));

/**
 * The end of the journey in two movements on one screen. First, four
 * questions about the month (what mattered, what surprised you, what was
 * difficult, what to remember), saved together. Then, without leaving,
 * "What will you carry forward?": choose up to three intentions for
 * Shawwal and the ordinary days after it.
 *
 * Storage is unchanged: "mattered" and "difficult" are the per-goal
 * `meaningful` and `unrealistic` lists, "surprised" is `learned`.
 */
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
  const [stage, setStage] = useState<Stage>(existingPlan.length > 0 ? "done" : "reflect");
  const [meaningful, setMeaningful] = useState<string[]>(initial?.meaningful ?? []);
  const [unrealistic, setUnrealistic] = useState<string[]>(initial?.unrealistic ?? []);
  const [learned, setLearned] = useState(initial?.learned ?? "");
  const [remember, setRemember] = useState(initial?.remember ?? "");
  const [suggestions, setSuggestions] = useState<ContinuationSuggestion[]>([]);
  const [plan, setPlan] = useState(existingPlan);
  const [toast, setToast] = useState<{ n: number; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const flip = (list: string[], set: (v: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  function submitReflection() {
    setError(null);
    startTransition(async () => {
      const result = await saveReflection({ meaningful, unrealistic, learned, remember });
      if (result.ok) {
        setSuggestions(result.suggestions);
        setToast({ n: (toast?.n ?? 0) + 1, text: "Your reflection is saved." });
        setStage("carry");
        window.scrollTo({ top: 0, behavior: "smooth" });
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
        setToast({ n: (toast?.n ?? 0) + 1, text: "Your plan is updated." });
        setStage("done");
      } else setError(result.error);
    });
  }

  const toastEl = toast && <Toast key={toast.n}>{toast.text}</Toast>;

  if (stage === "done") {
    return (
      <>
        {toastEl}
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <header className="flex flex-col gap-4 lg:col-span-7">
            <p className="t-meta text-muted-foreground">After Ramadan</p>
            <h1 className="t-display">Carry something forward.</h1>
          </header>
          <div className="flex justify-start lg:col-span-5 lg:justify-end">
            <Orbit motif="return" plate="maroon" size={220} />
          </div>
        </div>
        <ol className="grid gap-4 md:grid-cols-3">
          {plan.map((p, i) => (
            <li key={i} className="rise-in on-surface flex flex-col justify-between gap-8 rounded-[24px] bg-parchment p-6 text-night">
              <span className="flex items-baseline gap-2">
                <span className="t-figure text-[48px]">{p.daysPerWeek}</span>
                <span className="t-meta text-muted-foreground">{p.daysPerWeek === 1 ? "day" : "days"} a week</span>
              </span>
              <span className="t-title">{p.goal}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-4">
          <ButtonLink href={phase === "after" ? "/today" : "/plan"} variant="primary" arrow>
            {phase === "after" ? "Go to today" : "See my plan"}
          </ButtonLink>
          {phase === "after" && (
            <ButtonLink href="/shawwal" variant="link" arrow>
              Six fasts of Shawwal
            </ButtonLink>
          )}
          <Button variant="ghost" onClick={() => setStage("reflect")}>
            Reflect again
          </Button>
        </div>
      </>
    );
  }

  if (stage === "carry") {
    const included = suggestions.filter((s) => s.include).length;
    return (
      <>
        {toastEl}
        <header className="flex max-w-3xl flex-col gap-3">
          <p className="t-meta text-muted-foreground">Shawwal</p>
          <h1 className="t-display">What will you carry forward?</h1>
        </header>

        <ol className="q-focus grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {suggestions.map((s, i) => {
            const update = (patch: Partial<ContinuationSuggestion>) =>
              setSuggestions((current) => current.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            const locked = !s.include && included >= MAX_AFTER;
            return (
              <li
                key={s.sourceId}
                className={`q-focus-item flex flex-col gap-6 rounded-[28px] p-6 md:p-7 ${
                  s.include ? "on-maroon bg-maroon text-parchment" : "on-surface bg-parchment text-night"
                }`}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={s.include}
                  disabled={locked}
                  onClick={() => update({ include: !s.include })}
                  className="flex flex-col gap-2 text-left disabled:opacity-50"
                >
                  <span className="t-meta text-muted-foreground">{s.include ? "Keeping" : "Tap to keep"}</span>
                  <span className="t-heading">{s.version === "goal" ? s.goal : s.backup}</span>
                  <span className="t-ui text-muted-foreground">{s.why}</span>
                </button>
                {s.include && (
                  <div className="flex flex-col gap-5">
                    <ChoiceGroup
                      label="Which version"
                      value={s.version}
                      onChange={(v) => update({ version: v })}
                      options={[
                        { value: "goal" as const, label: `The plan, ${s.goalMinutes} min` },
                        { value: "backup" as const, label: `The backup, ${s.backupMinutes} min` },
                      ]}
                    />
                    <ChoiceGroup label="Days a week" value={s.daysPerWeek} onChange={(d) => update({ daysPerWeek: d })} options={DAYS} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {error && <ErrorText>{error}</ErrorText>}
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="primary" disabled={pending || included === 0} onClick={submitPlan} arrow={!pending}>
            {pending ? "Saving…" : "Create my Shawwal plan"}
          </Button>
          <span className="t-ui text-muted-foreground">
            {included} of {MAX_AFTER}
          </span>
          <Button variant="ghost" disabled={pending} onClick={() => setStage("reflect")}>
            Back
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-12">
        <header className="flex flex-col gap-6 lg:sticky lg:top-12 lg:col-span-5 lg:self-start">
          <p className="t-meta text-muted-foreground">Reflect</p>
          <h1 className="t-display">What did this Ramadan leave with you?</h1>
          <Orbit motif="intention" plate="maroon" size={240} className="hidden lg:block" />
        </header>

        <div className="flex flex-col gap-4 lg:col-span-7">
          <Question n={1} title="What mattered most?">
            <GoalPicks items={items} chosen={meaningful} onFlip={(id) => flip(meaningful, setMeaningful, id)} />
          </Question>
          <Question n={2} title="What surprised you?">
            <Writing value={learned} onChange={setLearned} label="What surprised you" />
          </Question>
          <Question n={3} title="What was difficult?">
            <GoalPicks items={items} chosen={unrealistic} onFlip={(id) => flip(unrealistic, setUnrealistic, id)} />
          </Question>
          <Question n={4} title="What do you want to remember?" tone="maroon">
            <Writing value={remember} onChange={setRemember} label="What you want to remember" letter />
          </Question>

          {error && <ErrorText>{error}</ErrorText>}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button variant="primary" disabled={pending} onClick={submitReflection} arrow={!pending}>
              {pending ? "Saving…" : "Save reflection"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

/** One question: a large numeral, the question, and the answer beneath. */
function Question({
  n,
  title,
  tone = "parchment",
  children,
}: {
  n: number;
  title: string;
  tone?: "parchment" | "maroon";
  children: ReactNode;
}) {
  return (
    <section
      className={`flex flex-col gap-6 rounded-[28px] p-6 md:p-8 ${
        tone === "maroon" ? "on-maroon bg-maroon text-parchment" : "on-surface bg-parchment text-night"
      }`}
    >
      <div className="flex items-end gap-4">
        <span className="wordmark text-[56px] leading-none" aria-hidden="true">
          {n}
        </span>
        <h2 className="t-heading pb-1">{title}</h2>
      </div>
      {children}
    </section>
  );
}

/** The month's intentions as pills: tap the ones that answer the question. Each shows how its days went. */
function GoalPicks({ items, chosen, onFlip }: { items: ReviewItem[]; chosen: string[]; onFlip: (id: string) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => {
        const on = chosen.includes(item.id);
        const s = item.stats;
        return (
          <li key={item.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => onFlip(item.id)}
              className={`flex w-full flex-col gap-1 rounded-2xl px-5 py-4 text-left transition-[background-color,transform] duration-200 hover:-translate-y-0.5 active:scale-y-[0.94] ${
                on ? "bg-[var(--chosen-bg)] text-[var(--chosen-fg)] [animation:squash-pop_460ms_var(--ease-out-soft)]" : "bg-wash hover:bg-wash-strong"
              }`}
            >
              <span className="t-title">{item.intention || item.goal}</span>
              <span className={`t-meta ${on ? "" : "text-muted-foreground"}`}>
                {s.marked === 0
                  ? `${item.goal}. No check-ins.`
                  : `${item.goal}. Did it ${s.completed}, part of it ${s.partial}, backup ${s.backup}, different ${s.adjust}`}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Writing({
  value,
  onChange,
  label,
  letter = false,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  letter?: boolean;
}) {
  return (
    <textarea
      aria-label={label}
      className={`ruled t-letter w-full resize-y border-0 bg-transparent text-ink placeholder:text-faint focus:outline-none ${letter ? "min-h-48" : "min-h-32"}`}
      placeholder={letter ? "Dear future me..." : "In your own words"}
      value={value}
      maxLength={2000}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
