"use client";

import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { approveProposal, askAgent, dismissProposal } from "./actions";
import { SLOT_LABELS } from "@/lib/types";
import { dailyMinutes, type PlanFields, type Proposal, type StoredChange, type TraceItem } from "@/lib/agent/types";
import { Button, ButtonLink } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/layout";
import { Textarea } from "@/components/ui/form";
import { Toast } from "@/components/ui/toast";

type Goal = PlanFields & { id: string; intention: string };

type Turn =
  | { role: "user"; text: string }
  | { role: "assistant"; text: string; asks?: string[]; trace?: TraceItem[]; notice?: string | null; local?: boolean };

const STARTERS = [
  "I'm exhausted this week.",
  "Work got heavier.",
  "I'm travelling for a few days.",
  "I only have 20 minutes a day now.",
  "I'm unwell.",
];

/**
 * Qamah Agent. On the left, a notebook of what the person said and what
 * Qamah read and answered. On the right, the plan now, or a suggested change
 * as before and after with a reason for each goal, waiting for Approve.
 */
export function AgentScreen({
  goals,
  available,
  initialProposal,
}: {
  goals: Goal[];
  available: number | null;
  initialProposal: Proposal | null;
}) {
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(initialProposal);
  const [source, setSource] = useState<{ ai: boolean; model: string | null } | null>(
    initialProposal ? { ai: initialProposal.source === "ai", model: initialProposal.model } : null,
  );
  const [applied, setApplied] = useState<StoredChange[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [toast, setToast] = useState(0);
  const [thinking, startThinking] = useTransition();
  const [deciding, startDeciding] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const proposalRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (turns.length === 0) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    endRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "nearest" });
  }, [turns.length, thinking]);

  function send(text: string) {
    const message = text.trim();
    if (!message || thinking) return;
    setError(null);
    const history = turns.filter((t) => !(t.role === "assistant" && t.local)).map((t) => ({ role: t.role, text: t.text }));
    setTurns((t) => [...t, { role: "user", text: message }]);
    setDraft("");
    startThinking(async () => {
      const result = await askAgent(message, history);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setTurns((t) => [
        ...t,
        { role: "assistant", text: result.reply, asks: result.asks, trace: result.trace, notice: result.notice },
      ]);
      if (result.proposal) {
        setProposal(result.proposal);
        setSource({ ai: result.source === "ai", model: result.model });
        setApplied(null);
        setDecisionError(null);
        requestAnimationFrame(() => {
          if (window.matchMedia("(min-width: 1024px)").matches) return;
          const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          proposalRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
        });
      }
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      send(draft);
    }
  }

  function approve() {
    if (!proposal) return;
    setDecisionError(null);
    startDeciding(async () => {
      const result = await approveProposal(proposal.id);
      if (!result.ok) {
        setDecisionError(result.error);
        if (/changed|expired|already|valid/i.test(result.error)) setProposal(null);
        return;
      }
      setApplied(result.applied);
      setProposal(null);
      setToast((n) => n + 1);
      setTurns((t) => [...t, { role: "assistant", text: "Saved. Your plan is updated.", local: true }]);
      router.refresh();
    });
  }

  function reject() {
    if (!proposal) return;
    setDecisionError(null);
    startDeciding(async () => {
      await dismissProposal(proposal.id);
      setProposal(null);
      setTurns((t) => [...t, { role: "assistant", text: "Okay. Your plan stays as it is.", local: true }]);
    });
  }

  const planned = goals.reduce((s, g) => s + dailyMinutes(g), 0);

  return (
    <>
      {toast > 0 && <Toast key={toast}>Your plan is updated.</Toast>}

      <header className="flex flex-col gap-3">
        <p className="t-meta text-muted-foreground">Qamah Agent</p>
        <h1 className="t-display">When life changes, adjust.</h1>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-12">
        {/* The notebook */}
        <section aria-label="Talk it through" className="flex flex-col gap-6 rounded-3xl bg-surface p-6 text-ink md:p-8 lg:col-span-5">
          <h2 className="t-title">How are your days now?</h2>

          {turns.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  disabled={thinking}
                  className="sweep min-h-10 rounded-full bg-wash-strong px-4 text-left font-label text-[14px] font-medium text-ink transition-transform duration-200 hover:-translate-y-0.5 [--sweep:var(--color-maroon)] [--sweep-fg:var(--color-parchment)] disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {turns.length > 0 && (
            <ol className="flex flex-col gap-5" aria-live="polite">
              {turns.map((t, i) => (
                <li key={i} className="rise-in grid grid-cols-[56px_minmax(0,1fr)] gap-3">
                  <span className="t-meta pt-1 text-muted-foreground">{t.role === "user" ? "You" : "Qamah"}</span>
                  {t.role === "user" ? (
                    <p className="t-letter">{t.text}</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <p className="t-body">{t.text}</p>
                      {t.notice && <p className="t-ui underline decoration-2 underline-offset-4">{t.notice}</p>}
                      {t.asks && t.asks.length > 0 && (
                        <ul className="flex flex-col gap-1">
                          {t.asks.map((a) => (
                            <li key={a} className="t-ui font-medium">
                              {a}
                            </li>
                          ))}
                        </ul>
                      )}
                      {t.trace && t.trace.length > 0 && (
                        <ul aria-label="What Qamah looked at" className="flex flex-wrap gap-1.5">
                          {t.trace.map((x) => (
                            <li key={x.label} className="t-meta rounded-lg bg-wash px-2.5 py-1 text-muted-foreground">
                              {x.label}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </li>
              ))}
              {thinking && (
                <li className="grid grid-cols-[56px_minmax(0,1fr)] gap-3">
                  <span className="t-meta pt-1 text-muted-foreground">Qamah</span>
                  <p className="t-body text-muted-foreground motion-safe:animate-pulse">Reading your plan…</p>
                </li>
              )}
            </ol>
          )}
          <div ref={endRef} />

          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
          >
            <label htmlFor="agent-note" className="sr-only">
              Your note
            </label>
            <Textarea
              id="agent-note"
              personal
              value={draft}
              maxLength={1000}
              rows={3}
              placeholder="This week I…"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              className="min-h-24"
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant={proposal ? "secondary" : "primary"} arrow disabled={thinking || !draft.trim()}>
                {thinking ? "Thinking…" : "Send"}
              </Button>
              {error && <ErrorText>{error}</ErrorText>}
            </div>
          </form>
        </section>

        {/* The plan, or the suggestion */}
        <section ref={proposalRef} aria-label="Your plan" className="flex scroll-mt-20 flex-col gap-4 lg:col-span-7">
          {proposal ? (
            <ProposalCard
              proposal={proposal}
              source={source}
              available={available}
              deciding={deciding}
              error={decisionError}
              onApprove={approve}
              onReject={reject}
            />
          ) : applied ? (
            <Applied changes={applied} />
          ) : (
            <PlanNow goals={goals} planned={planned} available={available} error={decisionError} />
          )}
        </section>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */

function PlanNow({ goals, planned, available, error }: { goals: Goal[]; planned: number; available: number | null; error: string | null }) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-wash p-6 md:p-8">
      <div className="flex items-end justify-between gap-4">
        <h2 className="t-title">Your plan now</h2>
        <span className="flex items-baseline gap-1.5">
          <span className="t-figure text-[40px]">{planned}</span>
          <span className="t-meta text-muted-foreground">{available ? `of ${available} min` : "min"}</span>
        </span>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <ul className="flex flex-col gap-3">
        {goals.map((g) => (
          <li key={g.id} className="flex flex-col gap-1 rounded-[20px] bg-wash-strong p-5">
            <span className="t-meta text-muted-foreground">
              {SLOT_LABELS[g.slot]}
              {g.plan_version === "backup" ? " · On the backup" : ""}
            </span>
            <span className="t-title">
              {g.goal} · {g.goal_minutes} min
            </span>
            <span className="t-ui text-muted-foreground">
              Hard day: {g.backup} · {g.backup_minutes} min
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProposalCard({
  proposal,
  source,
  available,
  deciding,
  error,
  onApprove,
  onReject,
}: {
  proposal: Proposal;
  source: { ai: boolean; model: string | null } | null;
  available: number | null;
  deciding: boolean;
  error: string | null;
  onApprove: () => void;
  onReject: () => void;
}) {
  const before = proposal.changes.reduce((s, c) => s + dailyMinutes(c.before), 0);
  const after = proposal.changes.reduce((s, c) => s + dailyMinutes(c.after), 0);

  return (
    <article className="rise-in flex flex-col gap-6 rounded-3xl bg-surface p-6 text-ink md:p-8">
      <div className="flex flex-col gap-2">
        <span className="t-meta text-muted-foreground">
          Suggested change · {source?.ai === false ? "simple planner" : "Qamah Agent"}
        </span>
        <h2 className="t-heading">{proposal.summary}</h2>
      </div>

      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="t-meta text-muted-foreground">These goals, each day</span>
        <span className="t-figure text-[32px] text-muted-foreground line-through decoration-2">{before}</span>
        <span aria-hidden="true" className="t-title">→</span>
        <span className="t-figure text-[40px]">{after}</span>
        <span className="t-meta text-muted-foreground">min{available ? ` · you planned for ${available}` : ""}</span>
      </div>

      <ol className="flex flex-col gap-3">
        {proposal.changes.map((c) => (
          <li key={c.commitment_id} className="flex flex-col gap-4 rounded-[20px] bg-wash p-5">
            {c.intention && <span className="t-meta text-muted-foreground">{c.intention}</span>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Side label="Now" fields={c.before} other={c.after} />
              <Side label="Suggested" fields={c.after} other={c.before} highlight />
            </div>
            <p className="t-ui">
              <span className="font-semibold">Why: </span>
              {c.reason}
            </p>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" arrow disabled={deciding} onClick={onApprove}>
            {deciding ? "Saving…" : "Approve"}
          </Button>
          <Button variant="ghost" disabled={deciding} onClick={onReject}>
            Not now
          </Button>
        </div>
        <p className="t-meta text-muted-foreground">Nothing changes until you approve.</p>
        {error && <ErrorText>{error}</ErrorText>}
      </div>
    </article>
  );
}

/** One side of a before/after pair. Values that differ are underlined in maroon. */
function Side({ label, fields: f, other, highlight = false }: { label: string; fields: PlanFields; other: PlanFields; highlight?: boolean }) {
  const mark = (changed: boolean) => (highlight && changed ? "underline decoration-maroon decoration-2 underline-offset-4" : "");
  const following = f.plan_version === "backup" ? "The backup, for now" : "The full plan";
  return (
    <div className={`flex flex-col gap-2 rounded-2xl p-4 ${highlight ? "bg-parchment" : "bg-wash"}`}>
      <span className="t-meta text-muted-foreground">{label}</span>
      <span className="t-ui">
        <span className={mark(f.goal !== other.goal)}>{f.goal}</span> ·{" "}
        <span className={mark(f.goal_minutes !== other.goal_minutes)}>{f.goal_minutes} min</span>
      </span>
      <span className="t-ui text-muted-foreground">
        Hard day: <span className={mark(f.backup !== other.backup)}>{f.backup}</span> ·{" "}
        <span className={mark(f.backup_minutes !== other.backup_minutes)}>{f.backup_minutes} min</span>
      </span>
      <span className="t-meta">
        <span className={mark(f.slot !== other.slot)}>{SLOT_LABELS[f.slot]}</span>
        {" · "}
        <span className={mark(f.plan_version !== other.plan_version)}>{following}</span>
        {f.days_per_week < 7 || other.days_per_week < 7 ? (
          <>
            {" · "}
            <span className={mark(f.days_per_week !== other.days_per_week)}>{f.days_per_week} days a week</span>
          </>
        ) : null}
      </span>
    </div>
  );
}

function Applied({ changes }: { changes: StoredChange[] }) {
  return (
    <div className="on-maroon rise-in flex flex-col gap-5 rounded-3xl bg-maroon p-6 text-parchment md:p-8">
      <h2 className="t-heading">Your plan is updated.</h2>
      <ul className="flex flex-col gap-2">
        {changes.map((c) => (
          <li key={c.commitment_id} className="t-ui">
            {c.after.plan_version === "backup" ? c.after.backup : c.after.goal} · {dailyMinutes(c.before)} → {dailyMinutes(c.after)} min
          </li>
        ))}
      </ul>
      <ButtonLink href="/plan" variant="primary" arrow className="self-start">
        See your plan
      </ButtonLink>
    </div>
  );
}
