"use client";

import { useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { approveProposal, askAgent, dismissProposal } from "./actions";
import { SLOT_LABELS } from "@/lib/types";
import { dailyMinutes, type PlanFields, type Proposal, type StoredChange, type TraceItem } from "@/lib/agent/types";
import { Button } from "@/components/ui/button";
import { Card, ErrorText } from "@/components/ui/layout";
import { Toast } from "@/components/ui/toast";

type Goal = PlanFields & { id: string; intention: string };
type Turn = { role: "user" | "assistant"; text: string };
type Reply = { text: string; asks: string[]; by: string; notice: string | null; trace: TraceItem[] };

/** One-tap answers, as short as the check-in answers on Today. */
const QUICK = ["I'm tired", "Work got heavier", "I'm travelling", "I'm unwell", "Less time now"];

/**
 * Adjust, in the same shape as Today: a big word and one line, a maroon band
 * with the one question, then the plan card (or the suggestion, in place)
 * beside Qamah's latest answer. Only the last exchange is shown, so the page
 * never grows into a chat log; earlier turns still go to the agent.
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
  const [history, setHistory] = useState<Turn[]>([]);
  const [asked, setAsked] = useState<string | null>(null);
  const [reply, setReply] = useState<Reply | null>(null);
  const [draft, setDraft] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(initialProposal);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ n: number; text: string } | null>(null);
  const [thinking, startThinking] = useTransition();
  const [deciding, startDeciding] = useTransition();

  const planned = goals.reduce((s, g) => s + dailyMinutes(g), 0);
  const notify = (text: string) => setToast((t) => ({ n: (t?.n ?? 0) + 1, text }));

  function send(text: string) {
    const message = text.trim();
    if (!message || thinking) return;
    setError(null);
    setAsked(message);
    setDraft("");
    startThinking(async () => {
      const result = await askAgent(message, history);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setHistory((h) => [...h, { role: "user", text: message }, { role: "assistant", text: result.reply }]);
      setReply({
        text: result.reply,
        asks: result.asks,
        by: result.source === "ai" ? `AI · ${result.model ?? "Groq"}` : "Rule-based, not AI",
        notice: result.notice,
        trace: result.trace,
      });
      if (result.proposal) setProposal(result.proposal);
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(draft);
    }
  }

  function approve() {
    if (!proposal) return;
    setError(null);
    startDeciding(async () => {
      const result = await approveProposal(proposal.id);
      if (!result.ok) {
        setError(result.error);
        if (/changed|expired|already|valid/i.test(result.error)) setProposal(null);
        return;
      }
      setProposal(null);
      notify("Your plan is updated.");
      router.refresh();
    });
  }

  function reject() {
    if (!proposal) return;
    startDeciding(async () => {
      await dismissProposal(proposal.id);
      setProposal(null);
      notify("Your plan stays as it is.");
    });
  }

  return (
    <>
      {toast && <Toast key={toast.n}>{toast.text}</Toast>}

      {/* 1. Where you are: a big word, one line, and the day's minutes. */}
      <header className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="flex flex-col gap-3 lg:col-span-7">
          <p className="t-meta text-muted-foreground">Qamah Agent</p>
          <h1 className="font-display text-[clamp(56px,7vw,96px)] font-medium leading-[0.95]">Adjust.</h1>
          <p className="t-body max-w-[420px] text-muted-foreground">Plan for your weakest self.</p>
        </div>
        <div className="flex items-baseline gap-2 lg:col-span-5 lg:justify-end">
          <span className="t-figure text-[56px]">{planned}</span>
          <span className="t-meta text-muted-foreground">{available ? `of ${available} min a day` : "min a day"}</span>
        </div>
      </header>

      {/* 2. The one question, on the maroon band. */}
      <section
        aria-label="How are your days now?"
        className="on-maroon flex flex-col gap-5 rounded-[28px] bg-maroon p-7 text-parchment md:p-10"
      >
        <h2 className="font-display text-[clamp(28px,3.2vw,42px)] font-medium leading-[1.12]">How are your days now?</h2>
        <div className="flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button
              key={q}
              type="button"
              disabled={thinking}
              onClick={() => send(q)}
              className="sweep min-h-10 rounded-xl bg-wash-strong px-4 font-label text-[14px] font-medium text-parchment transition-transform duration-200 hover:-translate-y-0.5 active:scale-x-[1.06] active:scale-y-[0.88] disabled:opacity-50 [--sweep:var(--color-parchment)] [--sweep-fg:var(--color-maroon)]"
            >
              {q}
            </button>
          ))}
        </div>
        <form
          className="flex items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <label htmlFor="agent-note" className="sr-only">
            In your words
          </label>
          <textarea
            id="agent-note"
            value={draft}
            maxLength={1000}
            rows={1}
            placeholder="Or in your words…"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            className="min-h-12 flex-1 resize-none border-0 border-b-2 border-rule bg-transparent px-0 py-3 text-[17px] text-parchment placeholder:text-faint focus:border-parchment focus:outline-none"
          />
          <Button
            type="submit"
            variant={proposal ? "secondary" : "primary"}
            size="icon"
            disabled={thinking || !draft.trim()}
            aria-label="Send"
          >
            →
          </Button>
        </form>
      </section>

      {/* 3. The plan (or the suggestion, in place) beside Qamah's answer. */}
      <div className="grid items-start gap-4 lg:grid-cols-12">
        <Card as="section" padding="none" className="flex flex-col lg:col-span-8">
          <div className="flex flex-wrap items-end justify-between gap-4 px-6 pt-7 md:px-8 md:pt-8">
            <div className="flex flex-col gap-1">
              <span className="t-meta text-muted-foreground">{proposal ? "Suggested" : "Your plan"}</span>
              <h2 className="t-heading">{proposal ? "A lighter plan" : "As it is now"}</h2>
            </div>
            {proposal && <MinutesChange changes={proposal.changes} />}
          </div>

          <ol className="flex flex-col">
            {proposal
              ? proposal.changes.map((c, i) => <ChangeRow key={c.commitment_id} change={c} first={i === 0} />)
              : goals.map((g, i) => <GoalRow key={g.id} goal={g} first={i === 0} />)}
          </ol>

          {proposal && (
            <div className="flex flex-wrap items-center gap-3 px-6 pt-2 pb-7 md:px-8 md:pb-8">
              <Button variant="primary" arrow={!deciding} disabled={deciding} onClick={approve}>
                {deciding ? "Saving…" : "Approve"}
              </Button>
              <Button variant="ghost" disabled={deciding} onClick={reject}>
                Not now
              </Button>
            </div>
          )}
          {error && (
            <div className="px-6 pb-7 md:px-8">
              <ErrorText>{error}</ErrorText>
            </div>
          )}
        </Card>

        <aside aria-live="polite" className="flex flex-col gap-4 lg:col-span-4">
          {(thinking || reply) && (
            <section className="rise-in flex flex-col gap-4 rounded-[28px] bg-wash p-6">
              {asked && <p className="t-ui text-muted-foreground">“{asked}”</p>}
              {thinking ? (
                <p className="t-body motion-safe:animate-pulse">Reading your plan…</p>
              ) : (
                reply && (
                  <>
                    <p className="t-body">{reply.text}</p>
                    {reply.asks[0] && <p className="t-ui font-medium">{reply.asks[0]}</p>}
                    {reply.notice && <p className="t-meta underline decoration-2 underline-offset-4">{reply.notice}</p>}
                    <p className="t-meta text-muted-foreground" title={reply.trace.map((t) => t.label).join(" · ")}>
                      {reply.by}
                    </p>
                  </>
                )
              )}
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */

/** A goal as Today shows it: when, what, the backup, and the minutes. */
function GoalRow({ goal: g, first }: { goal: Goal; first: boolean }) {
  const backupNow = g.plan_version === "backup";
  return (
    <li
      className={`grid gap-3 px-6 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start md:px-8 ${first ? "" : "border-t-2 border-rule"}`}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="t-meta text-muted-foreground">
          {SLOT_LABELS[g.slot]}
          {backupNow ? " · Backup for now" : ""}
        </span>
        <h3 className="t-title">{backupNow ? g.backup : g.goal}</h3>
        <span className="t-ui text-muted-foreground">{backupNow ? `The goal: ${g.goal}` : `Backup: ${g.backup}`}</span>
      </div>
      <span className="flex items-baseline gap-1">
        <span className="t-figure text-[36px]">{dailyMinutes(g)}</span>
        <span className="t-meta text-muted-foreground">min</span>
      </span>
    </li>
  );
}

/** A suggested change, in the same row shape: the new plan, the old minutes struck through, one line of why. */
function ChangeRow({ change: c, first }: { change: StoredChange; first: boolean }) {
  const a = c.after;
  const b = c.before;
  const backupNow = a.plan_version === "backup";
  const was = dailyMinutes(b);
  const now = dailyMinutes(a);
  const slotChanged = a.slot !== b.slot;
  const backupChanged = a.backup !== b.backup || a.backup_minutes !== b.backup_minutes;
  return (
    <li
      className={`rise-in grid gap-3 px-6 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start md:px-8 ${first ? "" : "border-t-2 border-rule"}`}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="t-meta text-muted-foreground">
          <span className={slotChanged ? "underline decoration-maroon decoration-2 underline-offset-4" : ""}>
            {SLOT_LABELS[a.slot]}
          </span>
          {backupNow ? " · Backup for now" : ""}
        </span>
        <h3 className="t-title">{backupNow ? a.backup : a.goal}</h3>
        {!backupNow && backupChanged && (
          <span className="t-ui text-muted-foreground">
            Backup: {a.backup} · {a.backup_minutes} min
          </span>
        )}
        <span className="t-ui">{c.reason}</span>
      </div>
      <span className="flex items-baseline gap-2">
        {was !== now && <span className="t-meta text-muted-foreground line-through decoration-2">{was}</span>}
        <span className="t-figure text-[36px]">{now}</span>
        <span className="t-meta text-muted-foreground">min</span>
      </span>
    </li>
  );
}

function MinutesChange({ changes }: { changes: StoredChange[] }) {
  const before = changes.reduce((s, c) => s + dailyMinutes(c.before), 0);
  const after = changes.reduce((s, c) => s + dailyMinutes(c.after), 0);
  if (before === after) return null;
  return (
    <span className="t-meta text-muted-foreground">
      {before} → {after} min
    </span>
  );
}
