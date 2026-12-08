import { cookies } from "next/headers";
import { io } from "next/cache";
import { DEMO_COOKIE, START_COOKIE, TZ_COOKIE, getArc, isISODate, type Arc } from "./ramadan-day";

/**
 * The arc for this request, for Server Components and Server Actions.
 * Demo mode pins it to the date in the demo cookie; otherwise it reads the
 * clock in the visitor's time zone, from the first of Ramadan the person
 * confirmed (the start-offset cookie, mirrored from setups.start_offset).
 * Call it inside a <Suspense> boundary.
 *
 * `io()` runs on every path, demo included: callers read the clock right
 * after this (Supabase's getClaims checks token expiry with Date.now()),
 * so the whole subtree must be marked request-time, not only the branch
 * that reads the clock here.
 */
export async function readArc(): Promise<{ arc: Arc; demo: boolean }> {
  const store = await cookies();
  await io();
  const pinned = store.get(DEMO_COOKIE)?.value;
  if (isISODate(pinned)) return { arc: getArc({ date: pinned }), demo: true };
  const timeZone = decode(store.get(TZ_COOKIE)?.value);
  const startOffset = Number(store.get(START_COOKIE)?.value ?? 0);
  return { arc: getArc({ timeZone, startOffset }), demo: false };
}

/** The pinned demo date, or null outside demo mode. */
export async function readDemoDate(): Promise<string | null> {
  const store = await cookies();
  const pinned = store.get(DEMO_COOKIE)?.value;
  return isISODate(pinned) ? pinned : null;
}

function decode(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}
