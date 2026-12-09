import { addDays, isStruggling, type Arc } from "@/lib/ramadan-day";
import { SLOT_LABELS, type Commitment, type Setup } from "@/lib/types";
import { dailyMinutes, type AgentCheckin } from "./types";

/**
 * analyze_plan: a rule-based reading of the plan against the time the person
 * has and their real check-ins. No AI. The model gets this as a tool result,
 * and the fallback planner builds on it when the model is unavailable.
 * Nothing here is invented: with no check-ins, it says so.
 */

export type Energy = "low" | "medium" | "high";

export type Circumstances = {
  /** Minutes a day they say they have now, if they said. */
  available_minutes?: number | null;
  energy?: Energy | null;
};

export type Issue = {
  kind:
    | "over_time"
    | "backup_not_small"
    | "crowded_slot"
    | "struggling"
    | "often_different"
    | "long_goal"
    | "no_checkins";
  commitment_id?: string;
  detail: string;
};

export type GoalReading = {
  commitment_id: string;
  goal: string;
  plan_version: "goal" | "backup";
  slot: string;
  minutes_now: number;
  goal_minutes: number;
  backup_minutes: number;
  /** Counts over the window. Days without a mark are "unmarked", not failures. */
  checkins: { completed: number; partial: number; backup: number; different: number; unmarked: number };
  struggling: boolean;
};

export type PlanAnalysis = {
  phase: Arc["phase"];
  today: string;
  window: { from: string | null; to: string; days: number };
  planned_minutes: number;
  backup_only_minutes: number;
  available_minutes: number | null;
  available_source: "said_now" | "setup" | "unknown";
  energy: Energy | null;
  has_checkin_data: boolean;
  rest_days_in_window: number;
  goals: GoalReading[];
  issues: Issue[];
};

const BACKUP_SHARE = 0.6;
const LONG_GOAL = 60;

export function analyzePlan({
  arc,
  commitments,
  setup,
  checkins,
  rest,
  circumstances = {},
  windowDays = 14,
}: {
  arc: Arc;
  commitments: Commitment[];
  setup: Setup | null;
  checkins: AgentCheckin[];
  rest: string[];
  circumstances?: Circumstances;
  windowDays?: number;
}): PlanAnalysis {
  const issues: Issue[] = [];
  const planned = commitments.reduce((s, c) => s + dailyMinutes(c), 0);
  const backupOnly = commitments.reduce((s, c) => s + c.backup_minutes, 0);

  const said = circumstances.available_minutes;
  const available = said && said > 0 ? Math.round(said) : setup?.available_minutes ?? null;
  const availableSource = said && said > 0 ? "said_now" : setup ? "setup" : "unknown";

  // The window of days check-ins could exist for: from the first of the month
  // (or the last `windowDays` days) up to today. Before Ramadan there are none.
  const started = arc.phase !== "before";
  const earliest = addDays(arc.date, -(windowDays - 1));
  const from = started ? (arc.start > earliest ? arc.start : earliest) : null;
  const restSet = new Set(rest);
  const windowDates: string[] = [];
  if (from) for (let d = from; d <= arc.date; d = addDays(d, 1)) windowDates.push(d);
  const workingDates = windowDates.filter((d) => !restSet.has(d));
  const inWindow = checkins.filter((c) => from !== null && c.on_date >= from && c.on_date <= arc.date);

  const goals: GoalReading[] = commitments.map((c) => {
    const mine = inWindow.filter((k) => k.commitment_id === c.id);
    const count = (s: AgentCheckin["state"]) => mine.filter((k) => k.state === s).length;
    // Today may simply not be marked yet: don't count it as unmarked.
    const marked = new Set(mine.map((k) => k.on_date));
    const unmarked = workingDates.filter((d) => d !== arc.date && !marked.has(d)).length;
    return {
      commitment_id: c.id,
      goal: c.goal,
      plan_version: c.plan_version,
      slot: SLOT_LABELS[c.slot],
      minutes_now: dailyMinutes(c),
      goal_minutes: c.goal_minutes,
      backup_minutes: c.backup_minutes,
      checkins: { completed: count("completed"), partial: count("partial"), backup: count("backup"), different: count("adjust"), unmarked },
      struggling: isStruggling(c.id, arc.date, inWindow),
    };
  });

  if (available !== null && planned > available) {
    issues.push({
      kind: "over_time",
      detail: `The plan takes ${planned} min a day, more than the ${available} min ${availableSource === "said_now" ? "they say they have now" : "they planned for"}.`,
    });
  }
  if (circumstances.energy === "low" && available !== null && backupOnly > available) {
    issues.push({ kind: "over_time", detail: `Even all the backups (${backupOnly} min) don't fit in ${available} min.` });
  }

  for (const c of commitments) {
    if (c.backup_minutes > Math.max(5, c.goal_minutes * BACKUP_SHARE)) {
      issues.push({
        kind: "backup_not_small",
        commitment_id: c.id,
        detail: `"${c.goal}": the backup takes ${c.backup_minutes} of ${c.goal_minutes} min, too close to the full plan for a hard day.`,
      });
    }
    if (c.goal_minutes > LONG_GOAL) {
      issues.push({ kind: "long_goal", commitment_id: c.id, detail: `"${c.goal}" takes ${c.goal_minutes} min in one sitting.` });
    }
  }

  const bySlot = new Map<string, Commitment[]>();
  for (const c of commitments) {
    if (c.slot === "anytime") continue;
    bySlot.set(c.slot, [...(bySlot.get(c.slot) ?? []), c]);
  }
  for (const [slot, list] of bySlot) {
    const minutes = list.reduce((s, c) => s + dailyMinutes(c), 0);
    const tight = slot === "before_fajr" ? 30 : 60;
    if (list.length > 1 && minutes > tight) {
      issues.push({
        kind: "crowded_slot",
        detail: `${list.length} goals (${minutes} min) are all ${SLOT_LABELS[slot as Commitment["slot"]].toLowerCase()}.`,
      });
    }
  }

  for (const g of goals) {
    if (g.struggling) issues.push({ kind: "struggling", commitment_id: g.commitment_id, detail: `"${g.goal}" has been hard lately (recent check-ins were partial or "today was different").` });
    else if (g.checkins.different >= 2) issues.push({ kind: "often_different", commitment_id: g.commitment_id, detail: `"${g.goal}" was marked "today was different" ${g.checkins.different} times.` });
  }

  const hasData = inWindow.length > 0;
  if (!hasData && commitments.length > 0) {
    issues.push({
      kind: "no_checkins",
      detail: started
        ? "There are no check-ins in this window. Don't infer progress; ask how it has gone."
        : "Ramadan hasn't started, so there are no check-ins yet.",
    });
  }

  return {
    phase: arc.phase,
    today: arc.date,
    window: { from, to: arc.date, days: windowDates.length },
    planned_minutes: planned,
    backup_only_minutes: backupOnly,
    available_minutes: available,
    available_source: availableSource,
    energy: circumstances.energy ?? null,
    has_checkin_data: hasData,
    rest_days_in_window: windowDates.filter((d) => restSet.has(d)).length,
    goals,
    issues,
  };
}
