import { SLOTS, type CommitmentDraft, type Responsibility, type Setup, type Slot } from "./types";

/**
 * The initial daily plan, built by rules from the person's own time and
 * goals. No AI: Qamah has to work without one.
 *
 * 1. Keep a margin: plan for 80% of the time they said they have, because
 *    Ramadan days run over.
 * 2. Walk the goals in their order of priority. A goal that fits in what's
 *    left goes in at full size. One that doesn't starts at its backup.
 * 3. If even the backups don't fit, everything starts at backup and the plan
 *    says so plainly.
 */

export type PlannedItem = {
  index: number;
  version: "goal" | "backup";
  minutes: number;
  slot: Slot;
};

export type DailyPlan = {
  items: PlannedItem[];
  budget: number;
  planned: number;
  wanted: number;
  notes: string[];
};

const MARGIN = 0.8;

/** Slots that clash with daytime responsibilities. */
const BUSY_DAYTIME: Responsibility[] = ["work", "study", "commute"];

export function suggestSlot(responsibilities: Responsibility[], index: number): Slot {
  const daytimeBusy = responsibilities.some((r) => BUSY_DAYTIME.includes(r));
  const options: Slot[] = daytimeBusy
    ? ["after_fajr", "after_iftar", "before_sleep"]
    : ["after_fajr", "midday", "after_iftar"];
  return options[index % options.length];
}

export function buildDailyPlan(setup: Setup, drafts: CommitmentDraft[]): DailyPlan {
  const budget = Math.max(5, Math.floor(setup.available_minutes * MARGIN));
  const wanted = drafts.reduce((sum, d) => sum + d.goal_minutes, 0);
  const backups = drafts.reduce((sum, d) => sum + d.backup_minutes, 0);
  const notes: string[] = [];

  let left = budget;
  const items: PlannedItem[] = drafts.map((d, index) => {
    const reserveForRest = drafts.slice(index + 1).reduce((sum, r) => sum + r.backup_minutes, 0);
    const fitsFull = d.goal_minutes + reserveForRest <= left;
    const version: PlannedItem["version"] = fitsFull ? "goal" : "backup";
    const minutes = fitsFull ? d.goal_minutes : d.backup_minutes;
    left -= minutes;
    return { index, version, minutes, slot: d.slot };
  });

  const planned = items.reduce((sum, i) => sum + i.minutes, 0);
  const startingSmall = items.filter((i) => i.version === "backup").length;

  if (startingSmall === 0) {
    notes.push(
      `Your goals take ${wanted} minutes a day and fit inside the ${budget} we planned for. Every goal starts at full size.`,
    );
  } else if (backups > budget) {
    notes.push(
      `Even the backups take ${backups} minutes, more than the ${budget} we planned for. Everything starts at its backup. Consider fewer goals or smaller backups.`,
    );
  } else {
    notes.push(
      `Your goals would take ${wanted} minutes a day. We planned for ${budget} of your ${setup.available_minutes}, leaving room for days that run over, so ${startingSmall === 1 ? "one goal starts" : `${startingSmall} goals start`} at its backup. Step up when it feels easy.`,
    );
  }

  if (setup.responsibilities.includes("caregiving")) {
    notes.push("On days when others need you more, the backup is the plan, not a failure of it.");
  }

  return { items, budget, planned, wanted, notes };
}

export function isSlot(value: string): value is Slot {
  return (SLOTS as readonly string[]).includes(value);
}
