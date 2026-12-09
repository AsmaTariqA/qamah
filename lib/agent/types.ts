import { SLOTS, type Commitment, type Slot } from "@/lib/types";
import type { CheckState } from "@/lib/ramadan-day";

/* Shared shapes for Qamah Agent. Safe to import from client components. */

/** The parts of a commitment the agent may suggest changing. Never the intention. */
export type PlanFields = {
  goal: string;
  goal_minutes: number;
  backup: string;
  backup_minutes: number;
  slot: Slot;
  plan_version: "goal" | "backup";
  days_per_week: number;
};

export const PLAN_FIELD_KEYS = [
  "goal",
  "goal_minutes",
  "backup",
  "backup_minutes",
  "slot",
  "plan_version",
  "days_per_week",
] as const satisfies readonly (keyof PlanFields)[];

/** One suggested change, as stored: the plan before, the plan after, and why. */
export type StoredChange = {
  commitment_id: string;
  intention: string;
  before: PlanFields;
  after: PlanFields;
  reason: string;
};

export type ProposalSource = "ai" | "rules";

export type Proposal = {
  id: string;
  summary: string;
  source: ProposalSource;
  model: string | null;
  changes: StoredChange[];
  created_at: string;
  expires_at: string;
};

/** A check-in as the agent sees it. Only real rows from the database. */
export type AgentCheckin = {
  commitment_id: string;
  on_date: string;
  state: CheckState;
  note: string | null;
};

/** What the agent looked at, shown to the person so it never seems to know more than it does. */
export type TraceItem = { tool: string; label: string };

export type ChatTurn = { role: "user" | "assistant"; text: string };

export type AgentReply = {
  reply: string;
  /** Short follow-up questions the agent wants answered, if any. */
  asks: string[];
  trace: TraceItem[];
  proposal: Proposal | null;
  source: ProposalSource;
  model: string | null;
  /** Why the rule-based planner answered instead of the AI, in plain words. */
  notice: string | null;
};

export function planFieldsOf(c: Commitment): PlanFields {
  return {
    goal: c.goal,
    goal_minutes: c.goal_minutes,
    backup: c.backup,
    backup_minutes: c.backup_minutes,
    slot: c.slot,
    plan_version: c.plan_version,
    days_per_week: c.days_per_week,
  };
}

/** Minutes a commitment takes on a normal day, given which version is the plan. */
export function dailyMinutes(f: Pick<PlanFields, "plan_version" | "goal_minutes" | "backup_minutes">): number {
  return f.plan_version === "backup" ? f.backup_minutes : f.goal_minutes;
}

export function isSlotValue(value: unknown): value is Slot {
  return typeof value === "string" && (SLOTS as readonly string[]).includes(value);
}

export function sameFields(a: PlanFields, b: PlanFields): boolean {
  return PLAN_FIELD_KEYS.every((k) => a[k] === b[k]);
}
