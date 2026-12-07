"use server";

import { readArc } from "@/lib/arc";
import { CHECK_STATES, type CheckState } from "@/lib/ramadan-day";
import { requireSession } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

/** The commitment, if it's this person's and active in the current phase. */
async function activeCommitment(commitmentId: string) {
  const { arc } = await readArc();
  const phase = arc.phase === "ramadan" ? "ramadan" : arc.phase === "after" ? "after" : null;
  const session = await requireSession();
  if (!phase) return { arc, session, commitment: null };
  const { data } = await session.supabase
    .from("commitments")
    .select("id, goal, goal_minutes, backup, backup_minutes, plan_version")
    .eq("id", commitmentId)
    .eq("phase", phase)
    .is("archived_at", null)
    .maybeSingle();
  return { arc, session, commitment: data };
}

/** Today's check-in for one commitment. The date comes from the arc, never the client. */
export async function setCheckin(commitmentId: string, state: CheckState): Promise<Result> {
  if (!CHECK_STATES.includes(state)) return { ok: false, error: "Unknown check-in." };
  const { arc, session, commitment } = await activeCommitment(commitmentId);
  if (!commitment) return { ok: false, error: "Check-ins aren't open today." };

  const { error } = await session.supabase.from("checkins").upsert(
    {
      user_id: session.userId,
      commitment_id: commitmentId,
      on_date: arc.date,
      state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "commitment_id,on_date" },
  );
  if (error) return { ok: false, error: "Couldn't save that. Try again." };
  return { ok: true };
}

export type AdjustInput =
  | { kind: "use_backup" }
  | { kind: "smaller"; goal: string; goal_minutes: number; backup: string; backup_minutes: number };

/** Makes a commitment smaller instead of dropping it, and records what changed. */
export async function adjustCommitment(commitmentId: string, input: AdjustInput): Promise<Result> {
  const { session, commitment } = await activeCommitment(commitmentId);
  if (!commitment) return { ok: false, error: "That goal can't be changed right now." };
  const now = new Date().toISOString();

  if (input.kind === "use_backup") {
    if (commitment.plan_version === "backup") return { ok: false, error: "The backup is already the plan." };
    const { error } = await session.supabase
      .from("commitments")
      .update({ plan_version: "backup", updated_at: now })
      .eq("id", commitmentId);
    if (error) return { ok: false, error: "Couldn't save that. Try again." };
    await session.supabase.from("adjustments").insert({
      user_id: session.userId,
      commitment_id: commitmentId,
      from_goal: commitment.goal,
      from_minutes: commitment.goal_minutes,
      to_goal: commitment.backup,
      to_minutes: commitment.backup_minutes,
      kind: "use_backup",
    });
    return { ok: true };
  }

  const goal = input.goal.trim();
  const backup = input.backup.trim();
  const gm = Number(input.goal_minutes);
  const bm = Number(input.backup_minutes);
  if (!goal || !backup) return { ok: false, error: "Give it a goal and a backup." };
  if (!Number.isInteger(gm) || !Number.isInteger(bm) || gm < 1 || bm < 1 || gm > 300) {
    return { ok: false, error: "Minutes should be whole numbers." };
  }
  if (bm > gm) return { ok: false, error: "The backup should take less time than the goal." };
  if (gm > commitment.goal_minutes) return { ok: false, error: "Smaller means fewer minutes than before." };

  const { error } = await session.supabase
    .from("commitments")
    .update({ goal, goal_minutes: gm, backup, backup_minutes: bm, plan_version: "goal", updated_at: now })
    .eq("id", commitmentId);
  if (error) return { ok: false, error: "Couldn't save that. Try again." };
  await session.supabase.from("adjustments").insert({
    user_id: session.userId,
    commitment_id: commitmentId,
    from_goal: commitment.goal,
    from_minutes: commitment.goal_minutes,
    to_goal: goal,
    to_minutes: gm,
    kind: "smaller",
  });
  return { ok: true };
}
