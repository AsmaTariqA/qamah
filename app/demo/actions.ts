"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteAllMyData, getCommitments } from "@/lib/data";
import { DEMO_COMMITMENTS, DEMO_LETTER, DEMO_REST_DAYS, DEMO_SETUP, demoState } from "@/lib/demo";
import { buildDailyPlan } from "@/lib/planner";
import { DEMO_COOKIE, DEMO_JUMPS, RAMADAN, dateOfRamadanDay, getArc, isISODate } from "@/lib/ramadan-day";
import { createClient, getSession } from "@/lib/supabase/server";

const COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax" as const,
  httpOnly: true,
  maxAge: 60 * 60 * 24 * 7,
};

/**
 * The demo runs in a guest (anonymous) session, never in someone's real
 * account, so a reset can't touch real data.
 */
async function guestSession(): Promise<{ supabase: SupabaseClient; userId: string }> {
  const existing = await getSession();
  if (existing?.isGuest) return existing;

  const supabase = await createClient();
  if (!supabase) throw new Error("Supabase isn't configured.");
  if (existing) await supabase.auth.signOut();
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) throw new Error("Couldn't start a guest session. Are anonymous sign-ins enabled?");
  return { supabase, userId: data.user.id };
}

async function requireGuest(): Promise<{ supabase: SupabaseClient; userId: string }> {
  const session = await getSession();
  if (!session?.isGuest) throw new Error("Demo controls only work in the demo's guest session.");
  return session;
}

async function seedPerson(supabase: SupabaseClient, userId: string) {
  const plan = buildDailyPlan(DEMO_SETUP, DEMO_COMMITMENTS);
  const { error: setupError } = await supabase.from("setups").insert({ user_id: userId, ...DEMO_SETUP });
  if (setupError) throw setupError;
  const { error } = await supabase.from("commitments").insert(
    DEMO_COMMITMENTS.map((c, i) => ({
      user_id: userId,
      phase: "ramadan",
      position: i + 1,
      ...c,
      plan_version: plan.items[i].version,
    })),
  );
  if (error) throw error;
  const { error: letterError } = await supabase.from("letters").insert({ user_id: userId, body: DEMO_LETTER });
  if (letterError) throw letterError;
}

/**
 * Fills in the demo month's check-ins for every Ramadan day before `date`
 * (all of them once Ramadan is over). Marks the visitor pressed themselves
 * are kept.
 */
async function seedCheckinsBefore(supabase: SupabaseClient, userId: string, date: string) {
  const arc = getArc({ date });
  const lastDay =
    arc.phase === "ramadan" && arc.day !== null ? arc.day - 1 : arc.phase === "before" ? 0 : RAMADAN.length;
  if (lastDay < 1) return;

  const restDays = DEMO_REST_DAYS.filter((d) => d <= lastDay);
  if (restDays.length > 0) {
    const { error: restError } = await supabase.from("rest_days").upsert(
      restDays.map((d) => ({ user_id: userId, on_date: dateOfRamadanDay(d) })),
      { onConflict: "user_id,on_date", ignoreDuplicates: true },
    );
    if (restError) throw restError;
  }

  const commitments = await getCommitments(supabase, "ramadan");
  const rows = commitments.flatMap((c, index) =>
    Array.from({ length: lastDay }, (_, d) => d + 1)
      .filter((day) => !restDays.includes(day))
      .map((day) => ({
        user_id: userId,
        commitment_id: c.id,
        on_date: dateOfRamadanDay(day),
        state: demoState(index, day),
      })),
  );
  const { error } = await supabase
    .from("checkins")
    .upsert(rows, { onConflict: "commitment_id,on_date", ignoreDuplicates: true });
  if (error) throw error;
}

/** Starts a fresh guest, seeds the sample person, and opens Day 1. */
export async function startDemo() {
  const { supabase, userId } = await guestSession();
  await deleteAllMyData(supabase, userId);
  await seedPerson(supabase, userId);
  (await cookies()).set(DEMO_COOKIE, DEMO_JUMPS[1].date, COOKIE_OPTIONS);
  redirect("/today");
}

/**
 * Starts a fresh guest with nothing filled in, a few days before Ramadan,
 * so the visitor sets up their own goals, backups and letter. Every later
 * jump then plays the month with what they wrote.
 */
export async function startOwnDemo() {
  const { supabase, userId } = await guestSession();
  await deleteAllMyData(supabase, userId);
  (await cookies()).set(DEMO_COOKIE, DEMO_JUMPS[0].date, COOKIE_OPTIONS);
  redirect("/prepare");
}

/** Jumps to a date, filling in what a real person would have checked in by then. */
export async function setDemoDay(date: string) {
  if (!isISODate(date)) return;
  const { supabase, userId } = await requireGuest();
  if ((await getCommitments(supabase, "ramadan")).length === 0) await seedPerson(supabase, userId);
  await seedCheckinsBefore(supabase, userId, date);
  (await cookies()).set(DEMO_COOKIE, date, COOKIE_OPTIONS);
  redirect("/today");
}

/** Clears the guest's data and starts the demo over. */
export async function resetDemo() {
  const session = await getSession();
  if (session?.isGuest) await deleteAllMyData(session.supabase, session.userId);
  (await cookies()).delete(DEMO_COOKIE);
  redirect("/demo");
}

/** Leaves the demo: ends the guest session. */
export async function exitDemo() {
  const supabase = await createClient();
  const session = await getSession();
  if (session?.isGuest) {
    await deleteAllMyData(session.supabase, session.userId);
    await supabase?.auth.signOut();
  }
  (await cookies()).delete(DEMO_COOKIE);
  redirect("/");
}
