import type { Commitment, DatedCheck, Reflection } from "./types";

/**
 * The post-Ramadan continuation plan, suggested by rules from the month's
 * own check-ins and the person's reflection. No AI. The person edits and
 * confirms it; nothing is carried over without their say.
 */

export type CommitmentStats = {
  marked: number;
  completed: number;
  partial: number;
  backup: number;
  adjust: number;
  /** Share of marked days that were kept in some form (completed, partial or backup). */
  keptRate: number;
  /** Share of marked days that were completed. */
  completedRate: number;
};

export function statsFor(commitmentId: string, checkins: DatedCheck[]): CommitmentStats {
  const mine = checkins.filter((c) => c.commitment_id === commitmentId);
  const count = (s: DatedCheck["state"]) => mine.filter((c) => c.state === s).length;
  const completed = count("completed");
  const partial = count("partial");
  const backup = count("backup");
  const adjust = count("adjust");
  const marked = mine.length;
  return {
    marked,
    completed,
    partial,
    backup,
    adjust,
    keptRate: marked ? (completed + partial + backup) / marked : 0,
    completedRate: marked ? completed / marked : 0,
  };
}

export type ContinuationSuggestion = {
  sourceId: string;
  include: boolean;
  version: "goal" | "backup";
  daysPerWeek: number;
  goal: string;
  goalMinutes: number;
  backup: string;
  backupMinutes: number;
  why: string;
};

/** At most three habits carry over: a few meaningful ones, not everything. */
export const MAX_AFTER = 3;

export function suggestContinuation(
  commitments: Commitment[],
  checkins: DatedCheck[],
  reflection: Reflection,
): ContinuationSuggestion[] {
  const suggestions = commitments.map((c): ContinuationSuggestion => {
    const s = statsFor(c.id, checkins);
    const meaningful = reflection.meaningful.includes(c.id);
    const unrealistic = reflection.unrealistic.includes(c.id);
    const base = {
      sourceId: c.id,
      goal: c.goal,
      goalMinutes: c.goal_minutes,
      backup: c.backup,
      backupMinutes: c.backup_minutes,
    };

    if (unrealistic) {
      return {
        ...base,
        include: meaningful,
        version: "backup",
        daysPerWeek: 2,
        why: "You found the full version unrealistic. If you keep it, keep the backup, twice a week.",
      };
    }
    if (meaningful && s.completedRate >= 0.6) {
      return {
        ...base,
        include: true,
        version: "goal",
        daysPerWeek: 5,
        why: `You completed it on ${s.completed} of ${s.marked} days you checked in. It can stay at full size, most days.`,
      };
    }
    if (meaningful && s.keptRate >= 0.5) {
      return {
        ...base,
        include: true,
        version: "backup",
        daysPerWeek: 5,
        why: "What lasted was mostly the backup. Make that the habit, most days.",
      };
    }
    if (meaningful) {
      return {
        ...base,
        include: true,
        version: "backup",
        daysPerWeek: 2,
        why: "It mattered but was hard to hold. Start with the backup, twice a week.",
      };
    }
    return {
      ...base,
      include: false,
      version: "backup",
      daysPerWeek: 2,
      why: "You didn't mark this as meaningful, so it isn't carried over unless you choose to.",
    };
  });

  // Respect the cap: keep the first MAX_AFTER included, in priority order.
  let included = 0;
  return suggestions.map((s) => {
    if (!s.include) return s;
    included++;
    return included <= MAX_AFTER ? s : { ...s, include: false };
  });
}
