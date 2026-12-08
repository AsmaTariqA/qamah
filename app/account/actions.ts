"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { deleteAllMyData } from "@/lib/data";
import { DEMO_COOKIE } from "@/lib/ramadan-day";
import { clearStartCookie } from "@/lib/start";
import { createClient, getSession, requireSession } from "@/lib/supabase/server";

export async function signOut() {
  const session = await getSession();
  // A demo guest's data goes with them.
  if (session?.isGuest) await deleteAllMyData(session.supabase, session.userId);
  const supabase = await createClient();
  await supabase?.auth.signOut();
  (await cookies()).delete(DEMO_COOKIE);
  await clearStartCookie();
  redirect("/");
}

/** Deletes everything this person has written in Qamah. The sign-in itself stays. */
export async function deleteMyData() {
  const { supabase, userId } = await requireSession();
  await deleteAllMyData(supabase, userId);
  await clearStartCookie();
  redirect("/prepare");
}
