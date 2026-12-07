"use server";

import { buildDailyPlan, isSlot } from "@/lib/planner";
import { requireSession } from "@/lib/supabase/server";
import { RESPONSIBILITIES, type CommitmentDraft, type Responsibility, type Setup } from "@/lib/types";

export type ActionResult = { ok: true } | { ok: false; error: string };

export type PrepareInput = {
  setup: Setup;
  drafts: CommitmentDraft[];
  letter: string;
};

function minutes(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 300 ? n : null;
}

/** Saves the setup, the goals with the generated plan, and seals the letter. */
export async function savePrepare(input: PrepareInput): Promise<ActionResult> {
  const improve = input.setup.improve.trim();
  const available = Number(input.setup.available_minutes);
  const responsibilities = input.setup.responsibilities.filter((r): r is Responsibility =>
    (RESPONSIBILITIES as readonly string[]).includes(r),
  );
  if (!improve) return { ok: false, error: "Tell us what you'd like this Ramadan to change." };
  if (!Number.isInteger(available) || available < 5 || available > 600) {
    return { ok: false, error: "Choose how much time you really have each day." };
  }

  const drafts: CommitmentDraft[] = [];
  for (const d of input.drafts.slice(0, 3)) {
    const goal = d.goal.trim();
    const backup = d.backup.trim();
    if (!goal && !backup) continue;
    const goalMinutes = minutes(d.goal_minutes);
    const backupMinutes = minutes(d.backup_minutes);
    if (!goal || !backup) return { ok: false, error: "Every goal needs a backup, the smaller version for hard days." };
    if (!goalMinutes || !backupMinutes) return { ok: false, error: "Give each goal and backup a time in minutes." };
    if (backupMinutes > goalMinutes) return { ok: false, error: "A backup should take less time than its goal." };
    if (goal.length > 200 || backup.length > 200 || d.intention.length > 300) {
      return { ok: false, error: "Keep each goal short." };
    }
    drafts.push({
      intention: d.intention.trim(),
      goal,
      goal_minutes: goalMinutes,
      backup,
      backup_minutes: backupMinutes,
      slot: isSlot(d.slot) ? d.slot : "anytime",
    });
  }
  if (drafts.length === 0) return { ok: false, error: "Set at least one goal." };

  const letter = input.letter.trim();
  if (!letter) return { ok: false, error: "Write a few lines to your week-two self before sealing." };
  if (letter.length > 4000) return { ok: false, error: "Keep the letter under 4,000 characters." };

  const setup: Setup = { improve, available_minutes: available, responsibilities };
  const plan = buildDailyPlan(setup, drafts);

  const { supabase, userId } = await requireSession();

  const { count } = await supabase
    .from("commitments")
    .select("id", { count: "exact", head: true })
    .eq("phase", "ramadan");
  if ((count ?? 0) > 0) return { ok: false, error: "You've already prepared. Your plan is on Today." };

  const { error: setupError } = await supabase
    .from("setups")
    .upsert({ user_id: userId, ...setup, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (setupError) return { ok: false, error: "Couldn't save that. Try again." };

  const { error: commitmentError } = await supabase.from("commitments").insert(
    drafts.map((d, i) => ({
      user_id: userId,
      phase: "ramadan",
      position: i + 1,
      ...d,
      plan_version: plan.items[i].version,
    })),
  );
  if (commitmentError) return { ok: false, error: "Couldn't save your goals. Try again." };

  const { error: letterError } = await supabase
    .from("letters")
    .upsert({ user_id: userId, body: letter, sealed_at: new Date().toISOString(), opened_at: null }, { onConflict: "user_id" });
  if (letterError) return { ok: false, error: "Couldn't seal your letter. Try again." };

  return { ok: true };
}
