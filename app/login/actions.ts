"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "error"; message?: string };

/** Only same-site paths, so the sign-in can't bounce anyone elsewhere. */
export async function safeNext(next: FormDataEntryValue | string | null | undefined): Promise<string> {
  const value = typeof next === "string" ? next : "";
  return value.startsWith("/") && !value.startsWith("//") ? value : "/today";
}

/**
 * Starts Google sign-in. A first-time Google account gets a Qamah account
 * on the way back; nothing else is asked. Google returns to /auth/callback.
 */
export async function signInWithGoogle(_prev: LoginState, form: FormData): Promise<LoginState> {
  const next = await safeNext(form.get("next"));

  const supabase = await createClient();
  if (!supabase) return { status: "error", message: "Sign-in isn't set up yet." };

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const origin = `${proto}://${host}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    return { status: "error", message: "Couldn't reach Google. Try again." };
  }
  redirect(data.url);
}
