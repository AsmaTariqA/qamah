import type { CheckState, DatedCheck } from "./ramadan-day";

export type { CheckState, DatedCheck };

export const RESPONSIBILITIES = ["work", "study", "caregiving", "household", "health", "commute"] as const;
export type Responsibility = (typeof RESPONSIBILITIES)[number];

export const SLOTS = ["before_fajr", "after_fajr", "midday", "after_iftar", "before_sleep", "anytime"] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_LABELS: Record<Slot, string> = {
  before_fajr: "At suhoor",
  after_fajr: "After Fajr",
  midday: "Midday",
  after_iftar: "After iftar",
  before_sleep: "Before sleep",
  anytime: "Any time",
};

export type Setup = {
  improve: string;
  available_minutes: number;
  responsibilities: Responsibility[];
};

export type Commitment = {
  id: string;
  phase: "ramadan" | "after";
  position: number;
  intention: string;
  goal: string;
  goal_minutes: number;
  backup: string;
  backup_minutes: number;
  slot: Slot;
  plan_version: "goal" | "backup";
  days_per_week: number;
  source_id: string | null;
};

/** A commitment as drafted in Prepare, before it has an id. */
export type CommitmentDraft = Pick<
  Commitment,
  "intention" | "goal" | "goal_minutes" | "backup" | "backup_minutes" | "slot"
>;

export type Adjustment = {
  commitment_id: string;
  from_goal: string;
  to_goal: string;
  kind: "use_backup" | "smaller" | "edit";
  created_at: string;
};

export type SelfLetter = {
  body: string;
  sealed_at: string;
  opened_at: string | null;
};

export type StrangerLetter = {
  letter_id: string;
  letter_body: string;
};

export type Reflection = {
  meaningful: string[];
  unrealistic: string[];
  learned: string;
  remember: string;
};

export type ShawwalFast = {
  fast_number: number;
  fasted_on: string;
};
