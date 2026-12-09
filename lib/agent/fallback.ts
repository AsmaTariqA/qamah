import type { Commitment } from "@/lib/types";
import type { Energy, PlanAnalysis } from "./analyze";

/**
 * The rule-based planner used when Groq is unavailable (no key, rate limit,
 * timeout, no model). It reads simple signals from the person's own words,
 * builds on analyze_plan, and returns the same JSON shape the model would pass
 * to propose_plan_update, so it goes through the same validation. It never
 * claims to be the AI and never mentions progress the data doesn't show.
 */

export type Signals = {
  energy: Energy | null;
  available_minutes: number | null;
  busy: boolean;
  travel: boolean;
  unwell: boolean;
  better: boolean;
};

const LOW = /\b(tired|exhausted|drained|weak|low energy|no energy|burn(?:ed|t)? ?out|sleepy|fatigue|overwhelmed|struggl\w*|can'?t keep up|too much)\b/i;
const UNWELL = /\b(sick|ill|unwell|fever|flu|cold|headache|migraine|pain|period|pregnan\w*|hospital|injur\w*)\b/i;
const BUSY = /\b(work|job|shift|overtime|exam\w*|deadline\w*|busy|study|guests?|kids?|baby|caring|caregiving|family|school|office)\b/i;
const TRAVEL = /\b(travel\w*|trip|flight|journey|on the road|away from home)\b/i;
const BETTER = /\b(better|more energy|more time|recovered|back on track|going well|easier)\b/i;

export function readSignals(message: string): Signals {
  const text = message.toLowerCase();
  let minutes: number | null = null;
  const hours = text.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/);
  const mins = text.match(/(\d{1,3})\s*(?:minutes?|mins?|m)\b/);
  if (hours) minutes = Math.round(Number(hours[1]) * 60);
  if (mins) minutes = (minutes ?? 0) + Number(mins[1]);
  if (minutes !== null && (minutes < 1 || minutes > 600)) minutes = null;

  const unwell = UNWELL.test(text);
  const low = LOW.test(text) || unwell;
  const better = BETTER.test(text) && !low;
  return {
    energy: low ? "low" : better ? "high" : null,
    available_minutes: minutes,
    busy: BUSY.test(text),
    travel: TRAVEL.test(text),
    unwell,
    better,
  };
}

const NICE = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 45, 60, 90, 120, 150, 180, 240, 300];
function nice(n: number): number {
  const target = Math.max(1, n);
  let best = NICE[0];
  for (const v of NICE) if (v <= target) best = v;
  return best;
}

type RawChange = {
  commitment_id: string;
  goal_minutes?: number;
  backup_minutes?: number;
  plan_version?: "goal" | "backup";
  reason: string;
};

export function fallbackProposal(
  signals: Signals,
  analysis: PlanAnalysis,
  commitments: Commitment[],
): { summary: string; changes: RawChange[] } | null {
  if (commitments.length === 0) return null;
  const byId = new Map(analysis.goals.map((g) => [g.commitment_id, g]));
  const flagged = (kind: string, id: string) => analysis.issues.some((i) => i.kind === kind && i.commitment_id === id);

  // How much of the day to plan for.
  let budget = analysis.available_minutes ?? analysis.planned_minutes;
  if (signals.available_minutes) budget = signals.available_minutes;
  else if (signals.unwell || signals.travel) budget = Math.round(Math.min(budget, analysis.planned_minutes) * 0.4);
  else if (signals.energy === "low") budget = Math.round(Math.min(budget, analysis.planned_minutes) * 0.5);
  else if (signals.busy) budget = Math.round(Math.min(budget, analysis.planned_minutes) * 0.7);
  budget = Math.max(commitments.length, budget);

  const why = signals.unwell
    ? "you're unwell"
    : signals.travel
      ? "you're travelling"
      : signals.energy === "low"
        ? "your energy is low"
        : signals.busy
          ? "your days are fuller now"
          : signals.available_minutes
            ? `you have about ${signals.available_minutes} min a day now`
            : "the plan asks for more than your day holds";

  const changes: RawChange[] = [];
  const over = analysis.planned_minutes > budget;
  const scale = over ? budget / analysis.planned_minutes : 1;

  for (const c of commitments) {
    const reading = byId.get(c.id);
    const change: RawChange = { commitment_id: c.id, reason: "" };
    const reasons: string[] = [];

    // A backup that's nearly the whole plan can't carry a hard day.
    let backupMinutes = c.backup_minutes;
    if (flagged("backup_not_small", c.id)) {
      backupMinutes = nice(Math.max(1, Math.min(10, Math.round(c.goal_minutes * 0.3))));
      if (backupMinutes < c.backup_minutes) {
        change.backup_minutes = backupMinutes;
        reasons.push(`the backup took ${c.backup_minutes} of ${c.goal_minutes} min, so it couldn't carry a hard day; ${backupMinutes} min can`);
      } else backupMinutes = c.backup_minutes;
    }

    const struggling = reading?.struggling ?? false;
    const switchToBackup =
      c.plan_version === "goal" && (signals.unwell || signals.travel || (struggling && (signals.energy === "low" || over)));

    if (switchToBackup) {
      change.plan_version = "backup";
      reasons.push(
        struggling
          ? `recent check-ins show this one has been hard, and ${why}: the backup becomes the plan for now`
          : `${why}, so the backup becomes the plan for now`,
      );
    } else if (over && c.plan_version === "goal") {
      const target = nice(Math.max(backupMinutes, Math.round(c.goal_minutes * scale)));
      if (target < c.goal_minutes) {
        change.goal_minutes = target;
        if (backupMinutes > target) change.backup_minutes = nice(Math.max(1, Math.floor(target / 3)));
        reasons.push(`${why}: ${target} min instead of ${c.goal_minutes} keeps it going without crowding the day`);
      }
    }

    if (reasons.length > 0) {
      const text = reasons.join("; ");
      change.reason = text.charAt(0).toUpperCase() + text.slice(1) + ".";
      changes.push(change);
    }
  }

  if (changes.length === 0) return null;
  return {
    summary: `A lighter plan because ${why}. Keep every goal, make each one smaller.`,
    changes,
  };
}

/** The fallback's reply, in Qamah's voice, honest about what it knows. */
export function fallbackReply(signals: Signals, analysis: PlanAnalysis, hasProposal: boolean): { reply: string; asks: string[] } {
  const parts: string[] = [];
  if (!analysis.has_checkin_data) {
    parts.push(
      analysis.phase === "before"
        ? "Ramadan hasn't started, so there are no check-ins yet. I'm going on your plan and what you told me."
        : "You haven't checked in during these days, so I'm going on your plan and what you told me.",
    );
  } else {
    const hard = analysis.goals.filter((g) => g.struggling).map((g) => `"${g.goal}"`);
    if (hard.length) parts.push(`Your check-ins show ${hard.join(" and ")} has been hard lately.`);
  }
  if (analysis.available_minutes !== null) {
    parts.push(`Your plan takes ${analysis.planned_minutes} min a day; ${analysis.available_source === "said_now" ? "you said you have" : "you planned for"} ${analysis.available_minutes}.`);
  }
  if (hasProposal) parts.push("Here's a lighter version. Nothing changes until you approve it.");
  else if (signals.better) parts.push("That's good to hear. Your plan can stay as it is.");
  else parts.push("Your plan already fits what you described, so I'd keep it as it is.");

  const asks: string[] = [];
  if (!signals.available_minutes && !signals.better) asks.push("How many minutes a day do you realistically have now?");
  return { reply: parts.join(" "), asks };
}
