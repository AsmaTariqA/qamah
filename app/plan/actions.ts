"use server";

import { isSlot } from "@/lib/planner";
import { requireSession } from "@/lib/supabase/server";
import type { Slot } from "@/lib/types";

type Result = { ok: true } | { ok: false; error: string };

export type PlanEdit = {
  intention: string;
  goal: string;
  goal_minutes: number;
  backup: string;
  backup_minutes: number;
  slot: Slot;
};

/**
 * Edits one commitment from the Plan screen: its intention, the plan, the
 * backup, their minutes and the time of day. Any time, in any phase. A
 * changed plan is recorded as an "edit" adjustment so "What changed" shows it.
 */
export async function editCommitment(commitmentId: string, input: PlanEdit): Promise<Result> {
  const intention = input.intention.trim();
  const goal = input.goal.trim();
  const backup = input.backup.trim();
  const gm = Number(input.goal_minutes);
  const bm = Number(input.backup_minutes);
  if (!goal || !backup) return { ok: false, error: "Every plan needs a backup, a smaller alternative." };
  if (!Number.isInteger(gm) || !Number.isInteger(bm) || gm < 1 || bm < 1 || gm > 300) {
    return { ok: false, error: "Minutes should be whole numbers." };
  }
  if (bm > gm) return { ok: false, error: "The backup should take less time than the plan." };
  if (goal.length > 200 || backup.length > 200 || intention.length > 300) return { ok: false, error: "Keep it short." };
  if (!isSlot(input.slot)) return { ok: false, error: "Choose a time of day." };

  const session = await requireSession();
  const { data: before } = await session.supabase
    .from("commitments")
    .select("id, goal, goal_minutes")
    .eq("id", commitmentId)
    .is("archived_at", null)
    .maybeSingle();
  if (!before) return { ok: false, error: "Couldn't save this. Try again." };

  const { error } = await session.supabase
    .from("commitments")
    .update({
      intention,
      goal,
      goal_minutes: gm,
      backup,
      backup_minutes: bm,
      slot: input.slot,
      updated_at: new Date().toISOString(),
    })
    .eq("id", commitmentId);
  if (error) return { ok: false, error: "Couldn't save this. Try again." };

  if (before.goal !== goal || before.goal_minutes !== gm) {
    await session.supabase.from("adjustments").insert({
      user_id: session.userId,
      commitment_id: commitmentId,
      from_goal: before.goal,
      from_minutes: before.goal_minutes,
      to_goal: goal,
      to_minutes: gm,
      kind: "edit",
    });
  }
  return { ok: true };
}
