"use server";

import { readArc } from "@/lib/arc";
import { MAX_AFTER, suggestContinuation, type ContinuationSuggestion } from "@/lib/continuity";
import { getCheckins, getCommitments } from "@/lib/data";
import { canReflect } from "@/lib/ramadan-day";
import { requireSession } from "@/lib/supabase/server";
import type { Reflection } from "@/lib/types";

/** Saves the reflection and returns the suggested continuation plan. */
export async function saveReflection(
  input: Reflection,
): Promise<{ ok: true; suggestions: ContinuationSuggestion[] } | { ok: false; error: string }> {
  const { arc } = await readArc();
  if (!canReflect(arc)) return { ok: false, error: "The reflection opens at the end of Ramadan." };

  const { supabase, userId } = await requireSession();
  const commitments = await getCommitments(supabase, "ramadan");
  const ids = new Set(commitments.map((c) => c.id));
  const reflection: Reflection = {
    meaningful: input.meaningful.filter((id) => ids.has(id)),
    unrealistic: input.unrealistic.filter((id) => ids.has(id)),
    learned: input.learned.trim().slice(0, 2000),
    remember: input.remember.trim().slice(0, 2000),
  };

  const { error } = await supabase
    .from("reflections")
    .upsert({ user_id: userId, ...reflection, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return { ok: false, error: "Couldn't save your reflection. Try again." };

  const checkins = await getCheckins(supabase);
  return { ok: true, suggestions: suggestContinuation(commitments, checkins, reflection) };
}

export type AfterChoice = {
  sourceId: string;
  version: "goal" | "backup";
  daysPerWeek: number;
};

/** Turns the chosen habits into the post-Ramadan commitments. Replaces any earlier plan. */
export async function saveContinuation(choices: AfterChoice[]): Promise<{ ok: true } | { ok: false; error: string }> {
  const { arc } = await readArc();
  if (!canReflect(arc)) return { ok: false, error: "The plan opens at the end of Ramadan." };
  if (choices.length === 0) return { ok: false, error: "Choose at least one habit to keep." };
  if (choices.length > MAX_AFTER) return { ok: false, error: `Keep it to ${MAX_AFTER} at most. A few, kept, is the point.` };

  const { supabase, userId } = await requireSession();
  const sources = await getCommitments(supabase, "ramadan");
  const byId = new Map(sources.map((c) => [c.id, c]));

  const rows = [];
  for (const [i, choice] of choices.entries()) {
    const source = byId.get(choice.sourceId);
    const days = Number(choice.daysPerWeek);
    if (!source || !Number.isInteger(days) || days < 1 || days > 7) {
      return { ok: false, error: "Something in the plan didn't match. Reload and try again." };
    }
    rows.push({
      user_id: userId,
      phase: "after",
      position: i + 1,
      intention: source.intention,
      goal: source.goal,
      goal_minutes: source.goal_minutes,
      backup: source.backup,
      backup_minutes: source.backup_minutes,
      slot: source.slot === "before_fajr" ? "after_fajr" : source.slot,
      plan_version: choice.version === "goal" ? "goal" : "backup",
      days_per_week: days,
      source_id: source.id,
    });
  }

  const now = new Date().toISOString();
  const { error: archiveError } = await supabase
    .from("commitments")
    .update({ archived_at: now })
    .eq("phase", "after")
    .is("archived_at", null);
  if (archiveError) return { ok: false, error: "Couldn't save your plan. Try again." };

  const { error } = await supabase.from("commitments").insert(rows);
  if (error) return { ok: false, error: "Couldn't save your plan. Try again." };
  return { ok: true };
}
