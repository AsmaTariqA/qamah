import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { START_COOKIE, toStartOffset } from "./ramadan-day";

const COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax" as const,
  httpOnly: true,
  maxAge: 60 * 60 * 24 * 400,
};

/**
 * Mirrors the saved start-date offset into the cookie readArc() reads, so the
 * arc never needs a database call. Server Actions and Route Handlers only.
 */
export async function writeStartCookie(offset: number): Promise<void> {
  const store = await cookies();
  const value = toStartOffset(offset);
  if (value === 0) store.delete(START_COOKIE);
  else store.set(START_COOKIE, String(value), COOKIE_OPTIONS);
}

/** After sign-in, on a new device: copies the saved offset into the cookie. */
export async function syncStartCookie(supabase: SupabaseClient): Promise<void> {
  const { data } = await supabase.from("setups").select("start_offset").maybeSingle();
  await writeStartCookie(Number(data?.start_offset ?? 0));
}

export async function clearStartCookie(): Promise<void> {
  (await cookies()).delete(START_COOKIE);
}
