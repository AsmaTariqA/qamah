"use server";

import { readArc } from "@/lib/arc";
import { getCheckins, getRestDays } from "@/lib/data";
import { canOpenSelfLetter, canReceiveStrangerLetter } from "@/lib/ramadan-day";
import { requireSession } from "@/lib/supabase/server";
import type { StrangerLetter } from "@/lib/types";

/** Breaks the seal on the letter to week-two self, if the arc allows it, and returns it. */
export async function openSelfLetter(): Promise<{ ok: true; body: string } | { ok: false; error: string }> {
  const { arc } = await readArc();
  const { supabase, userId } = await requireSession();
  const [checkins, rest] = await Promise.all([getCheckins(supabase), getRestDays(supabase)]);
  if (!canOpenSelfLetter(arc, checkins, rest)) return { ok: false, error: "Not yet. It's meant for week two." };

  const { data, error } = await supabase.from("letters").select("body, opened_at").eq("user_id", userId).maybeSingle();
  if (error || !data) return { ok: false, error: "Couldn't find your letter." };
  if (!data.opened_at) {
    await supabase.from("letters").update({ opened_at: new Date().toISOString() }).eq("user_id", userId);
  }
  return { ok: true, body: data.body };
}

/** Receives the one stranger letter this person will ever get. */
export async function receiveStrangerLetter(): Promise<
  { ok: true; letter: StrangerLetter | null } | { ok: false; error: string }
> {
  const { arc } = await readArc();
  if (!canReceiveStrangerLetter(arc)) return { ok: false, error: "Not yet." };
  const { supabase } = await requireSession();
  const { data, error } = await supabase.rpc("receive_stranger_letter");
  if (error) return { ok: false, error: "Couldn't fetch a letter. Try again." };
  return { ok: true, letter: ((data ?? []) as StrangerLetter[])[0] ?? null };
}

/** A letter for a stranger. It waits for manual approval before anyone receives it. */
export async function submitStrangerLetter(body: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const text = body.trim();
  if (!text) return { ok: false, error: "The letter is empty." };
  if (text.length > 2000) return { ok: false, error: "Keep it under 2,000 characters." };
  const { supabase, userId } = await requireSession();
  const { error } = await supabase.from("stranger_letters").insert({ author_id: userId, body: text });
  if (error) return { ok: false, error: "Couldn't send it. Try again." };
  return { ok: true };
}
