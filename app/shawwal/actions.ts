"use server";

import { readArc } from "@/lib/arc";
import { requireSession } from "@/lib/supabase/server";

/** Marks or unmarks one of the six fasts. The date comes from the arc. */
export async function toggleFast(
  fastNumber: number,
  done: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Number.isInteger(fastNumber) || fastNumber < 1 || fastNumber > 6) {
    return { ok: false, error: "There are six fasts." };
  }
  const { arc } = await readArc();
  if (arc.phase !== "after") return { ok: false, error: "The Shawwal fasts begin the day after Eid." };

  const { supabase, userId } = await requireSession();
  if (done) {
    const { error } = await supabase
      .from("shawwal_fasts")
      .upsert({ user_id: userId, fast_number: fastNumber, fasted_on: arc.date }, { onConflict: "user_id,fast_number" });
    if (error) return { ok: false, error: "Couldn't save that. Try again." };
  } else {
    const { error } = await supabase
      .from("shawwal_fasts")
      .delete()
      .eq("user_id", userId)
      .eq("fast_number", fastNumber);
    if (error) return { ok: false, error: "Couldn't save that. Try again." };
  }
  return { ok: true };
}
