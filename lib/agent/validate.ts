import type { Commitment } from "@/lib/types";
import { isSlotValue, planFieldsOf, sameFields, type PlanFields, type StoredChange } from "./types";

/**
 * Server-side validation of every plan update, whoever wrote it (the model,
 * the rule-based fallback, or a tampered request). The model never writes to
 * the database: its JSON goes through here, against the person's own
 * commitments, before it is stored as a proposal, and again before it is saved.
 */

export const LIMITS = {
  text: 200,
  reason: 300,
  summary: 600,
  minMinutes: 1,
  maxMinutes: 300,
  maxChanges: 3,
} as const;

export type ValidatedProposal = { summary: string; changes: StoredChange[] };

export type ValidationResult =
  | { ok: true; value: ValidatedProposal; warnings: string[] }
  | { ok: false; errors: string[]; warnings: string[] };

/** Trims, drops control characters and collapses whitespace. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function toMinutes(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value.trim()) : value;
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  return Math.min(LIMITS.maxMinutes, Math.max(LIMITS.minMinutes, Math.round(n)));
}

/** Rules every saved plan must meet, the same ones the Plan screen enforces. */
export function checkPlanFields(f: PlanFields): string | null {
  if (!f.goal || f.goal.length > LIMITS.text) return "Every plan needs a goal of 1 to 200 characters.";
  if (!f.backup || f.backup.length > LIMITS.text) return "Every plan needs a backup of 1 to 200 characters.";
  for (const m of [f.goal_minutes, f.backup_minutes]) {
    if (!Number.isInteger(m) || m < LIMITS.minMinutes || m > LIMITS.maxMinutes) return "Minutes must be whole numbers from 1 to 300.";
  }
  if (f.backup_minutes > f.goal_minutes) return "The backup must take no longer than the plan.";
  if (!isSlotValue(f.slot)) return "Unknown time of day.";
  if (f.plan_version !== "goal" && f.plan_version !== "backup") return "plan_version must be 'goal' or 'backup'.";
  if (!Number.isInteger(f.days_per_week) || f.days_per_week < 1 || f.days_per_week > 7) return "days_per_week must be 1 to 7.";
  return null;
}

/**
 * Validates a raw `propose_plan_update` payload against the person's active
 * commitments. Unknown fields (the intention included) are ignored; minutes
 * are rounded and clamped; a change that changes nothing is dropped.
 */
export function validateProposal(raw: unknown, commitments: Commitment[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!raw || typeof raw !== "object") return { ok: false, errors: ["Expected an object with summary and changes."], warnings };

  const input = raw as { summary?: unknown; changes?: unknown };
  const byId = new Map(commitments.map((c) => [c.id, c]));
  const list = Array.isArray(input.changes) ? input.changes : [];
  if (list.length === 0) errors.push("changes must be a non-empty array.");
  if (list.length > LIMITS.maxChanges) warnings.push(`Only the first ${LIMITS.maxChanges} changes were kept.`);

  const seen = new Set<string>();
  const changes: StoredChange[] = [];

  list.slice(0, LIMITS.maxChanges).forEach((item, i) => {
    if (!item || typeof item !== "object") {
      errors.push(`changes[${i}] is not an object.`);
      return;
    }
    const ch = item as Record<string, unknown>;
    const id = typeof ch.commitment_id === "string" ? ch.commitment_id : "";
    const current = byId.get(id);
    if (!current) {
      errors.push(`changes[${i}].commitment_id is not one of this person's current goals. Use an id from get_user_plan.`);
      return;
    }
    if (seen.has(id)) {
      errors.push(`changes[${i}] repeats a goal; put every change to one goal in one entry.`);
      return;
    }
    seen.add(id);

    const before = planFieldsOf(current);
    const after: PlanFields = { ...before };

    if ("goal" in ch && ch.goal !== undefined && ch.goal !== null) after.goal = cleanText(ch.goal, LIMITS.text);
    if ("backup" in ch && ch.backup !== undefined && ch.backup !== null) after.backup = cleanText(ch.backup, LIMITS.text);
    if ("goal_minutes" in ch && ch.goal_minutes !== undefined && ch.goal_minutes !== null) {
      const m = toMinutes(ch.goal_minutes);
      if (m === null) errors.push(`changes[${i}].goal_minutes must be a number.`);
      else after.goal_minutes = m;
    }
    if ("backup_minutes" in ch && ch.backup_minutes !== undefined && ch.backup_minutes !== null) {
      const m = toMinutes(ch.backup_minutes);
      if (m === null) errors.push(`changes[${i}].backup_minutes must be a number.`);
      else after.backup_minutes = m;
    }
    if ("slot" in ch && ch.slot !== undefined && ch.slot !== null) {
      if (isSlotValue(ch.slot)) after.slot = ch.slot;
      else errors.push(`changes[${i}].slot is not a known time of day.`);
    }
    if ("plan_version" in ch && ch.plan_version !== undefined && ch.plan_version !== null) {
      if (ch.plan_version === "goal" || ch.plan_version === "backup") after.plan_version = ch.plan_version;
      else errors.push(`changes[${i}].plan_version must be "goal" or "backup".`);
    }
    if ("days_per_week" in ch && ch.days_per_week !== undefined && ch.days_per_week !== null) {
      const d = Number(ch.days_per_week);
      if (!Number.isFinite(d)) errors.push(`changes[${i}].days_per_week must be a number.`);
      else after.days_per_week = Math.min(7, Math.max(1, Math.round(d)));
    }

    const problem = checkPlanFields(after);
    if (problem) {
      errors.push(`changes[${i}] (${current.goal}): ${problem}`);
      return;
    }
    if (sameFields(before, after)) {
      warnings.push(`changes[${i}] (${current.goal}) changed nothing and was dropped.`);
      return;
    }
    const reason = cleanText(ch.reason, LIMITS.reason);
    if (!reason) {
      errors.push(`changes[${i}] needs a reason the person can read.`);
      return;
    }
    changes.push({ commitment_id: id, intention: current.intention, before, after, reason });
  });

  const summary = cleanText(input.summary, LIMITS.summary);
  if (!summary) errors.push("summary is required.");

  if (errors.length > 0 || changes.length === 0) {
    if (changes.length === 0 && errors.length === 0) errors.push("No change in this proposal differs from the current plan.");
    return { ok: false, errors, warnings };
  }
  return { ok: true, value: { summary, changes }, warnings };
}

/** Checks a stored proposal's changes again right before saving. */
export function revalidateStored(changes: unknown): StoredChange[] | null {
  if (!Array.isArray(changes) || changes.length === 0 || changes.length > LIMITS.maxChanges) return null;
  const out: StoredChange[] = [];
  for (const c of changes) {
    if (!c || typeof c !== "object") return null;
    const ch = c as StoredChange;
    if (typeof ch.commitment_id !== "string" || !ch.before || !ch.after) return null;
    if (checkPlanFields(ch.after)) return null;
    out.push(ch);
  }
  return out;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}
