"use server";

import { letterProblem } from "@/lib/letter-safety";
import { createClient, getSession } from "@/lib/supabase/server";

export type WriteResult = { ok: true } | { ok: false; error: string };

/**
 * A letter for a stranger from the public /write page. No account needed.
 * It always lands as pending: a person reads it before anyone receives it.
 * `website` is a honeypot field people never see; bots fill it in.
 */
export async function submitPublicLetter(body: string, website = ""): Promise<WriteResult> {
  if (website.trim()) return { ok: true };
  const problem = letterProblem(body);
  if (problem) return { ok: false, error: problem };

  const session = await getSession();
  const supabase = session?.supabase ?? (await createClient());
  if (!supabase) return { ok: false, error: "Letters can't be sent right now. Try again later." };

  const { error } = await supabase.from("stranger_letters").insert({
    author_id: session?.userId ?? null,
    body: body.trim(),
    source: "write",
  });
  if (error) return { ok: false, error: "Couldn't send it. Try again." };
  return { ok: true };
}
