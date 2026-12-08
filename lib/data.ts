import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Adjustment,
  Commitment,
  DatedCheck,
  Reflection,
  SelfLetter,
  Setup,
  ShawwalFast,
} from "./types";

/* Reads for the signed-in user. RLS scopes every query to them. */

const COMMITMENT_COLUMNS =
  "id, phase, position, intention, goal, goal_minutes, backup, backup_minutes, slot, plan_version, days_per_week, source_id";

export async function getSetup(supabase: SupabaseClient): Promise<Setup | null> {
  const { data, error } = await supabase
    .from("setups")
    .select("improve, available_minutes, responsibilities")
    .maybeSingle();
  if (error) throw error;
  return data as Setup | null;
}

export async function getCommitments(
  supabase: SupabaseClient,
  phase: "ramadan" | "after",
): Promise<Commitment[]> {
  const { data, error } = await supabase
    .from("commitments")
    .select(COMMITMENT_COLUMNS)
    .eq("phase", phase)
    .is("archived_at", null)
    .order("position");
  if (error) throw error;
  return (data ?? []) as Commitment[];
}

export async function hasPrepared(supabase: SupabaseClient): Promise<boolean> {
  const { count, error } = await supabase
    .from("commitments")
    .select("id", { count: "exact", head: true })
    .eq("phase", "ramadan");
  if (error) throw error;
  return (count ?? 0) > 0;
}

export async function getCheckins(supabase: SupabaseClient, from?: string, to?: string): Promise<DatedCheck[]> {
  let query = supabase.from("checkins").select("commitment_id, on_date, state").order("on_date");
  if (from) query = query.gte("on_date", from);
  if (to) query = query.lte("on_date", to);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as DatedCheck[];
}

/** The dates this person marked as rest days. */
export async function getRestDays(supabase: SupabaseClient): Promise<string[]> {
  const { data, error } = await supabase.from("rest_days").select("on_date").order("on_date");
  if (error) throw error;
  return (data ?? []).map((r) => r.on_date as string);
}

/** The saved start-date offset, or null before Prepare. */
export async function getStartOffset(supabase: SupabaseClient): Promise<number | null> {
  const { data, error } = await supabase.from("setups").select("start_offset").maybeSingle();
  if (error) throw error;
  return data ? Number(data.start_offset ?? 0) : null;
}

export async function getAdjustments(supabase: SupabaseClient): Promise<Adjustment[]> {
  const { data, error } = await supabase
    .from("adjustments")
    .select("commitment_id, from_goal, to_goal, kind, created_at")
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as Adjustment[];
}

export async function getSelfLetter(supabase: SupabaseClient): Promise<SelfLetter | null> {
  const { data, error } = await supabase.from("letters").select("body, sealed_at, opened_at").maybeSingle();
  if (error) throw error;
  return data;
}

export async function hasStrangerLetter(supabase: SupabaseClient): Promise<boolean> {
  const { count, error } = await supabase
    .from("letter_deliveries")
    .select("user_id", { count: "exact", head: true });
  if (error) throw error;
  return (count ?? 0) > 0;
}

export async function getReflection(supabase: SupabaseClient): Promise<Reflection | null> {
  const { data, error } = await supabase
    .from("reflections")
    .select("meaningful, unrealistic, learned, remember")
    .maybeSingle();
  if (error) throw error;
  return data as Reflection | null;
}

export async function getShawwalFasts(supabase: SupabaseClient): Promise<ShawwalFast[]> {
  const { data, error } = await supabase.from("shawwal_fasts").select("fast_number, fasted_on").order("fast_number");
  if (error) throw error;
  return data ?? [];
}

/** Deletes everything this person has written. Used by the demo reset. */
export async function deleteAllMyData(supabase: SupabaseClient, userId: string): Promise<void> {
  // Check-ins and adjustments go with their commitments (on delete cascade).
  const tables = [
    "commitments",
    "setups",
    "letters",
    "letter_deliveries",
    "reflections",
    "shawwal_fasts",
    "rest_days",
  ] as const;
  for (const table of tables) {
    const { error } = await supabase.from(table).delete().eq("user_id", userId);
    if (error) throw error;
  }
}
